"use server";

import { createClient } from "@supabase/supabase-js";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { plannerAccess } from "@/lib/access";
import {
  adContentSchema,
  generateAsset,
  generateCampaignAssets,
  landingPageContentSchema,
  registrationFormContentSchema,
  validateAssetCompliance,
  type AssetContent,
  type AssetKind,
} from "@/lib/assets";
import { eastern, type Brief } from "@/lib/planning";

function getServerClient() {
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!key) return null;
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function mapRpcError(error: { code?: string; message?: string }, fallback: string) {
  if (error.code === "40001") {
    return "Campaign or asset changed. Reload before continuing.";
  }
  if (error.code === "23505") {
    return error.message?.includes("launched")
      ? "Campaign has already been launched."
      : "Drafts were already generated. Reload to view them.";
  }
  if (error.code === "PGRST202") {
    return "The Phase 4 migration is missing. Apply 20261230090000_assets_and_launch.sql.";
  }
  return fallback;
}

const campaignVersionSchema = z.object({
  campaignId: z.uuid(),
  version: z.number().int().positive(),
});

export async function reopenPlan(
  input: unknown,
): Promise<{ error: string } | { ok: true }> {
  const access = await plannerAccess();
  if (access.status !== 200) {
    return { error: "Sign in with a Marketing account to edit the plan." };
  }
  const parsed = campaignVersionSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const server = getServerClient();
  if (!server) return { error: "Server Supabase key is missing." };

  const { error } = await server.rpc("reopen_campaign_plan", {
    actor: access.user.id,
    target: parsed.data.campaignId,
    expected_version: parsed.data.version,
  });
  if (error) return { error: mapRpcError(error, "Could not reopen plan.") };

  revalidatePath("/", "layout");
  return { ok: true };
}

export async function generateDrafts(
  input: unknown,
): Promise<{ error: string } | { ok: true }> {
  const access = await plannerAccess();
  if (access.status !== 200) {
    return { error: "Sign in with a Marketing account to generate drafts." };
  }
  const parsed = campaignVersionSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const { data: campaign, error: fetchError } = await access.db
    .from("campaigns")
    .select(
      "id,version,status,title,program,event_type,event_at,audience,goal,budget_cents,recommendations(channel,selected)",
    )
    .eq("id", parsed.data.campaignId)
    .eq("version", parsed.data.version)
    .single();

  if (fetchError || !campaign) {
    return { error: "Campaign changed or unavailable. Reload first." };
  }
  if (campaign.status !== "in_review") {
    return { error: "Approve the channel plan before generating drafts." };
  }

  const selectedChannels = (
    campaign.recommendations as Array<{ channel: string; selected: boolean }>
  )
    .filter((r) => r.selected)
    .map((r) => r.channel);

  if (!selectedChannels.length) {
    return { error: "Select at least one channel before generating drafts." };
  }

  const brief: Brief & { event_at: string } = {
    title: campaign.title,
    program: campaign.program,
    event_type: campaign.event_type as Brief["event_type"],
    audience: campaign.audience,
    goal: campaign.goal,
    budget_cents: campaign.budget_cents,
    event_at: campaign.event_at,
  };
  const items = generateCampaignAssets(brief, selectedChannels, 0);

  const server = getServerClient();
  if (!server) return { error: "Server Supabase key is missing." };

  const { error } = await server.rpc("generate_campaign_assets", {
    actor: access.user.id,
    target: campaign.id,
    expected_version: campaign.version,
    items,
  });
  if (error) return { error: mapRpcError(error, "Could not generate drafts.") };

  revalidatePath("/", "layout");
  return { ok: true };
}

const saveAssetSchema = z.object({
  assetId: z.uuid(),
  revision: z.number().int().positive(),
  content: z.unknown(),
});

function parseContentByKind(kind: AssetKind, raw: unknown) {
  if (kind === "ad") return adContentSchema.safeParse(raw);
  if (kind === "landing_page") return landingPageContentSchema.safeParse(raw);
  return registrationFormContentSchema.safeParse(raw);
}

export async function saveAssetDraft(
  input: unknown,
): Promise<{ error: string } | { revision: number }> {
  const access = await plannerAccess();
  if (access.status !== 200) {
    return { error: "Sign in with a Marketing account to save drafts." };
  }
  const parsed = saveAssetSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const { data: asset, error: assetErr } = await access.db
    .from("assets")
    .select("id,kind,revision")
    .eq("id", parsed.data.assetId)
    .single();
  if (assetErr || !asset) {
    return { error: "Asset not found. Reload to continue." };
  }

  const contentParsed = parseContentByKind(
    asset.kind as AssetKind,
    parsed.data.content,
  );
  if (!contentParsed.success) {
    return { error: contentParsed.error.issues[0].message };
  }

  const server = getServerClient();
  if (!server) return { error: "Server Supabase key is missing." };

  const { data, error } = await server.rpc("save_campaign_asset", {
    actor: access.user.id,
    asset_id: asset.id,
    expected_revision: parsed.data.revision,
    new_content: contentParsed.data,
    operation: "edit",
  });
  if (error) return { error: mapRpcError(error, "Could not save draft.") };

  revalidatePath("/", "layout");
  return { revision: data as number };
}

const assetRevisionSchema = z.object({
  assetId: z.uuid(),
  revision: z.number().int().positive(),
});

export async function regenerateAssetDraft(
  input: unknown,
): Promise<{ error: string } | { revision: number }> {
  const access = await plannerAccess();
  if (access.status !== 200) {
    return { error: "Sign in with a Marketing account to regenerate drafts." };
  }
  const parsed = assetRevisionSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const { data: asset, error: assetErr } = await access.db
    .from("assets")
    .select("id,campaign_id,kind,channel,content,revision")
    .eq("id", parsed.data.assetId)
    .single();
  if (assetErr || !asset) {
    return { error: "Asset not found. Reload to continue." };
  }

  const { data: campaign, error: campErr } = await access.db
    .from("campaigns")
    .select("title,program,event_type,event_at,audience,goal,budget_cents")
    .eq("id", asset.campaign_id)
    .single();
  if (campErr || !campaign) {
    return { error: "Campaign not found." };
  }

  const currentVariant =
    typeof (asset.content as { variant?: unknown })?.variant === "number"
      ? (asset.content as { variant: number }).variant
      : 0;
  const nextVariant = (currentVariant + 1) % 3;

  const brief: Brief & { event_at: string } = {
    title: campaign.title,
    program: campaign.program,
    event_type: campaign.event_type as Brief["event_type"],
    audience: campaign.audience,
    goal: campaign.goal,
    budget_cents: campaign.budget_cents,
    event_at: campaign.event_at,
  };
  const spec =
    asset.kind === "ad"
      ? ({ kind: "ad", channel: asset.channel ?? "Meta Ads" } as const)
      : asset.kind === "landing_page"
        ? ({ kind: "landing_page", channel: null } as const)
        : ({ kind: "registration_form", channel: null } as const);

  const newContent = generateAsset(brief, spec, nextVariant);

  const server = getServerClient();
  if (!server) return { error: "Server Supabase key is missing." };

  const { data, error } = await server.rpc("save_campaign_asset", {
    actor: access.user.id,
    asset_id: asset.id,
    expected_revision: parsed.data.revision,
    new_content: newContent,
    operation: "regenerate",
  });
  if (error) return { error: mapRpcError(error, "Could not regenerate draft.") };

  revalidatePath("/", "layout");
  return { revision: data as number };
}

export async function approveAsset(
  input: unknown,
): Promise<{ error: string } | { status: string }> {
  const access = await plannerAccess();
  if (access.status !== 200) {
    return { error: "Sign in with a Marketing account to approve assets." };
  }
  const parsed = assetRevisionSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const { data: asset, error: assetErr } = await access.db
    .from("assets")
    .select("id,kind,channel,content,revision")
    .eq("id", parsed.data.assetId)
    .single();
  if (assetErr || !asset) {
    return { error: "Asset not found. Reload to continue." };
  }
  if (asset.revision !== parsed.data.revision) {
    return { error: "Asset changed. Reload before approving." };
  }

  const issues = validateAssetCompliance(
    asset.kind as AssetKind,
    asset.channel,
    asset.content as AssetContent,
  );
  if (issues.length > 0) {
    return { error: issues[0] };
  }

  const server = getServerClient();
  if (!server) return { error: "Server Supabase key is missing." };

  const { data, error } = await server.rpc("approve_campaign_asset", {
    actor: access.user.id,
    asset_id: asset.id,
    expected_revision: parsed.data.revision,
  });
  if (error) return { error: mapRpcError(error, "Could not approve asset.") };

  revalidatePath("/", "layout");
  return { status: data as string };
}

const launchSchema = campaignVersionSchema.extend({
  confirmed: z.literal(true, {
    error: "Confirm the launch checklist before launching.",
  }),
});

export async function launchCampaign(
  input: unknown,
): Promise<{ error: string } | { launchedAt: string }> {
  const access = await plannerAccess();
  if (access.status !== 200) {
    return { error: "Sign in with a Marketing account to launch campaigns." };
  }
  const parsed = launchSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const { data: campaign, error: fetchErr } = await access.db
    .from("campaigns")
    .select(
      "id,version,status,event_at,recommendations(channel,selected),assets(id,kind,channel,content,revision,approved_by,approved_at)",
    )
    .eq("id", parsed.data.campaignId)
    .single();

  if (fetchErr || !campaign) {
    return { error: "Campaign not found. Reload before launching." };
  }
  if (campaign.status === "launched") {
    return { error: "Campaign has already been launched." };
  }
  if (campaign.version !== parsed.data.version) {
    return { error: "Campaign changed. Reload before launching." };
  }
  if (Date.parse(campaign.event_at) <= Date.now()) {
    return {
      error: `Event date (${eastern(campaign.event_at)}) is in the past. Reopen the brief to update it.`,
    };
  }

  const assets = (campaign.assets ?? []) as Array<{
    id: string;
    kind: AssetKind;
    channel: string | null;
    content: AssetContent;
    approved_by: string | null;
    approved_at: string | null;
  }>;
  for (const asset of assets) {
    if (!asset.approved_by || !asset.approved_at) {
      return { error: "All campaign assets must be approved before launch." };
    }
    const issues = validateAssetCompliance(
      asset.kind,
      asset.channel,
      asset.content,
    );
    if (issues.length > 0) {
      return { error: issues[0] };
    }
  }

  const server = getServerClient();
  if (!server) return { error: "Server Supabase key is missing." };

  const { data, error } = await server.rpc("launch_campaign", {
    actor: access.user.id,
    target: parsed.data.campaignId,
    expected_version: parsed.data.version,
  });
  if (error) return { error: mapRpcError(error, "Could not launch campaign.") };

  revalidatePath("/", "layout");
  return { launchedAt: data as string };
}
