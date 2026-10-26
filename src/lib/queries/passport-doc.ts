import "server-only";
import { getStoryUnlocks } from "@/lib/queries/bracelet";
import { getRewardsSummary } from "@/lib/queries/account";
import type { PassportView } from "@/lib/queries/passport-view";
import { staticSiteUrl } from "@/lib/site";
import { parseVideo, pick } from "@/lib/story-content";
import {
  collectionLabel,
  communityLabel,
  originLine,
  longDate,
  shortDate,
  mrzLines,
  storyRows,
  rewardRows,
  type PassportDocData,
  type StoryRow,
  type RewardRow
} from "@/lib/passport-doc";

/**
 * The parts of a passport that depend on what has happened to the piece:
 * which stories its activation unlocked, and which rewards its owner has been
 * paid for. `rewardsFor` is the account whose progress may be shown (the
 * signed-in owner on the public page); pass null to show the list with no
 * progress on it.
 */
export async function loadPassportExtras(args: {
  braceletId: string;
  status: "IN_STOCK" | "SOLD" | "ACTIVATED";
  videoUrl: string | null | undefined;
  rewardsFor: string | null;
}): Promise<{ stories: StoryRow[]; rewards: RewardRow[] }> {
  const [unlocked, summary] = await Promise.all([
    getStoryUnlocks(args.braceletId),
    args.rewardsFor ? getRewardsSummary(args.rewardsFor) : Promise.resolve(null)
  ]);
  const owner = summary
    ? {
        earnedLabels: new Set(summary.events.filter((e) => e.status === "EARNED").map((e) => e.label)),
        points: summary.earnedPoints
      }
    : null;
  return {
    stories: storyRows(unlocked, args.status === "ACTIVATED", Boolean(parseVideo(args.videoUrl))),
    rewards: rewardRows(owner)
  };
}

/** The address printed on the certificate: the site's own story link, without the scheme. */
export function certificateAddress(code: string): string {
  return `${staticSiteUrl().replace(/^https?:\/\//, "")}/nfc/${code}`;
}

/** Everything the passport and certificate cards need, for a piece as the public sees it. */
export async function loadPassportDoc(view: PassportView, viewerId: string | null): Promise<PassportDocData> {
  const { bracelet, images, content: c } = view;
  const isOwner = Boolean(viewerId && bracelet.ownerId === viewerId);
  const extras = await loadPassportExtras({
    braceletId: bracelet.id,
    status: bracelet.status,
    videoUrl: c?.artisanVideoUrl,
    rewardsFor: isOwner ? viewerId : null
  });
  const artisanName = String(pick(c?.artisanName, bracelet.artisan.name));
  return {
    code: bracelet.code,
    designName: String(pick(c?.itemName, bracelet.design.name)),
    imageId: images[0]?.id ?? null,
    collection: collectionLabel(bracelet.collection),
    editionNumber: bracelet.editionNumber,
    editionSize: bracelet.editionSize,
    origin: originLine(bracelet.artisan.origin, bracelet.community.county),
    artisanName,
    community: communityLabel(bracelet.community.name),
    created: shortDate(bracelet.createdAt),
    createdLong: longDate(bracelet.createdAt),
    activated: bracelet.activatedAt ? shortDate(bracelet.activatedAt) : null,
    stories: extras.stories,
    rewards: extras.rewards,
    mrz: mrzLines(artisanName, bracelet.code, bracelet.editionNumber, bracelet.editionSize),
    displayUrl: certificateAddress(bracelet.code)
  };
}
