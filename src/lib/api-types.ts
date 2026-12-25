// ============================================================================
// Backend types (Football Coach API — mirrors Prisma models)
// ============================================================================

export type Role = "ADMIN" | "USER";

export type User = {
  id: number;
  phone: string;
  email?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  birthDate?: string | null;
  avatarUrl?: string | null;
  /** set when the account is linked to Telegram (the bot's Mini App) */
  telegramId?: string | null;
  isVerified: boolean;
  isActive: boolean;
  roleId: number;
  role?: { id: number; name: Role };
  createdAt: string;
  updatedAt: string;
};

export type AgeCategory = {
  id: number;
  titleUz: string;
  titleRu: string;
  minAge: number;
  maxAge: number;
  iconUrl?: string | null;
  createdAt: string;
  updatedAt: string;
};

export type DrillMediaType = "ANIMATION" | "VIDEO" | "BOTH";

// Canonical animation schema (shared with the user web app's player/editor).
export type AnimActor = {
  id: string;
  kind?: "player" | "ball";
  color?: string;
  num?: number;
  path: [number, number][];
};
export type AnimFieldItem = {
  type: "cone" | "minigoal" | "goal" | "hurdle" | "ladder" | "line" | "text" | "mark";
  x?: number;
  y?: number;
  x2?: number;
  y2?: number;
  color?: string;
  text?: string;
  size?: number;
};
export type DrillAnimation = {
  field?: AnimFieldItem[];
  actors?: AnimActor[];
  ball?: string[];
  steps?: number;
  speed?: number;
  width?: number;
  height?: number;
};

/** A drill drawn on the Pro Football tactics board (imported library and the user site's board). */
export type PfAnimation = {
  format: "pf";
  width?: number;
  height?: number;
  dia?: string;
  source?: string;
  scene?: Record<string, unknown>;
};

/** UZ/RU text pair as PF stores it. */
export type TextPair = { uz: string; ru: string };
/** What a drill develops: skill keys + why, in both languages (one per drill). */
export type DrillBenefit = [string[], string, string];

export type DrillDiagram =
  | "dribble" | "pass" | "rondo" | "smallgame" | "sprint"
  | "warmup" | "shoot" | "gk" | "duel" | "overload";

export type Drill = {
  id: number;
  /** PF key (e.g. "e6-1"); ready plans point to drills by it */
  sourceId?: string | null;
  diagram?: DrillDiagram | null;
  /** key of the source book (Bilim → manbalar) */
  bookKey?: string | null;
  points?: TextPair[] | null;
  benefit?: DrillBenefit | null;
  /** false = hidden from coaches */
  isActive?: boolean;
  /** age label as the PF library shows it, e.g. "U8" */
  ageLabel?: string | null;
  titleUz: string;
  titleRu: string;
  descriptionUz?: string | null;
  descriptionRu?: string | null;
  developsUz?: string | null;
  developsRu?: string | null;
  tipsUz?: string | null;
  tipsRu?: string | null;
  doseUz?: string | null;
  doseRu?: string | null;
  mediaType: DrillMediaType;
  isFree?: boolean;
  videoUrl?: string | null;
  thumbnailUrl?: string | null;
  animation?: DrillAnimation | PfAnimation | null;
  ageCategories?: AgeCategory[];
  sortOrder?: number;
  createdAt: string;
  updatedAt: string;
};

export type TrainingCategory = {
  id: number;
  titleUz: string;
  titleRu: string;
  descriptionUz: string;
  descriptionRu: string;
  imageUrl?: string | null;
  ageCategoriesId: number;
  ageCategory?: AgeCategory;
  lessonCount?: number;
  createdAt: string;
  updatedAt: string;
};

export type BlockType = "TITLE" | "TEXT" | "VIDEO" | "IMAGE" | "FILE" | "HINT";

export type LessonBlock = {
  id: number;
  lessonId: number;
  blockType: BlockType;
  contentUz: string;
  contentRu: string;
  duration?: number | null;
  sequenceOrder: number;
  isFree?: boolean;
  isLocked?: boolean;
  createdAt: string;
  updatedAt: string;
};

export type TrainingLesson = {
  id: number;
  trainingCategoryId: number;
  trainingCategory?: TrainingCategory;
  titleUz: string;
  titleRu: string;
  isFree?: boolean;
  isLocked?: boolean;
  lessonBlocks?: LessonBlock[];
  createdAt: string;
  updatedAt: string;
};

export type MasterclassCategory = {
  id: number;
  titleUz: string;
  titleRu: string;
  descriptionUz: string;
  descriptionRu: string;
  imageUrl?: string | null;
  masterclassCount?: number;
  createdAt: string;
  updatedAt: string;
};

export type MasterclassBlock = {
  id: number;
  masterclassId: number;
  blockType: BlockType;
  contentUz: string;
  contentRu: string;
  duration?: number | null;
  sequenceOrder: number;
  createdAt: string;
  updatedAt: string;
};

export type Masterclass = {
  id: number;
  masterclassCategoryId: number;
  masterclassCategory?: MasterclassCategory;
  titleUz: string;
  titleRu: string;
  masterclassBlocks?: MasterclassBlock[];
  createdAt: string;
  updatedAt: string;
};

export type BookCategoryType = "BOOK" | "KONSPEKT";

// ---------------------------------------------------------------------------
// Legal documents
// ---------------------------------------------------------------------------

export type LegalDocumentType =
  | "PRIVACY_POLICY"
  | "TERMS_OF_SERVICE"
  | "OFFER_AGREEMENT"
  | "REQUISITES";

export type LegalDocument = {
  id: number;
  type: LegalDocumentType;
  version: number;
  titleUz: string;
  titleRu: string;
  contentUz: string;
  contentRu: string;
  isActive: boolean;
  publishedAt: string;
  createdAt: string;
  updatedAt: string;
};

export type BookCategory = {
  id: number;
  titleUz: string;
  titleRu: string;
  categoryType: BookCategoryType;
  createdAt: string;
  updatedAt: string;
};

export type DiscountType = "NONE" | "PERCENTAGE" | "FIXED_PRICE";

export type Book = {
  id: number;
  bookCategoryId: number;
  bookCategory?: BookCategory;
  titleUz: string;
  titleRu: string;
  descriptionUz: string;
  descriptionRu: string;
  fileUrl: string;
  coverImageUrl?: string | null;
  tacticHintImg?: string | null;
  author?: string | null;
  seriesUz?: string | null;
  seriesRu?: string | null;
  /** "Ichida nima bor": har qatorda bitta band */
  insideUz?: string | null;
  insideRu?: string | null;
  totalPages?: number | null;
  /** PDF'ning o'z tili */
  fileLang?: "uz" | "ru" | "en" | null;
  /** Shu kitobning ikkinchi tildagi nashri (bitta kartada) */
  altFileUrl?: string | null;
  altFileLang?: "uz" | "ru" | "en" | null;
  altTotalPages?: number | null;
  basePrice: number;
  discountType: DiscountType;
  discountPercent: number;
  fixedDiscountPrice?: number | null;
  createdAt: string;
  updatedAt: string;
  isActive?: boolean;
};

export type PlanFeature = {
  uz: string;
  ru: string;
  highlight?: boolean;
};

export type SubscriptionPlan = {
  id: number;
  titleUz: string;
  titleRu: string;
  descriptionUz: string;
  descriptionRu: string;
  durationDays: number;
  basePrice: number;
  discountType: DiscountType;
  discountPercent: number;
  fixedDiscountPrice?: number | null;
  isActive: boolean;
  features: PlanFeature[];
  createdAt: string;
  updatedAt: string;
};

export type Subscription = {
  id: number;
  userId: number;
  startDate: string;
  endDate: string;
  isActive: boolean;
  subscriptionsPlansId: number;
  subscriptionsPlan?: SubscriptionPlan;
  user?: User;
  createdAt: string;
  updatedAt: string;
};

export type NotificationType =
  | "SYSTEM"
  | "LESSON"
  | "BOOK"
  | "SUBSCRIPTION"
  | "AI_CHAT";

export type Notification = {
  id: number;
  userId: number;
  type: NotificationType;
  titleUz: string;
  titleRu: string;
  messageUz: string;
  messageRu: string;
  relatedId?: number | null;
  isRead: boolean;
  createdAt: string;
  updatedAt: string;
};

// ============================================================================
// Stats (admin/stats)
// ============================================================================

export type StatsOverview = {
  users: { total: number; active: number; newLast7d: number; newLast30d: number };
  subscriptions: { active: number; activeTrials: number; expired: number; totalEver: number };
  revenue: {
    totalSuccess: number;
    last7d: number;
    last30d: number;
    pendingAmount: number;
  };
  content: {
    lessons: number;
    books: number;
    booksArchived: number;
    drills: number;
    planTemplates: number;
    trainingCategories: number;
    ageCategories: number;
  };
  engagement: {
    totalLessonProgress: number;
    completedLessons: number;
    aiChatsTotal: number;
    matchesTotal: number;
    matchCoaches: number;
    parentsLinked: number;
    parentMessages: number;
    ledgerCoaches: number;
  };
};

export type RevenuePoint = { date: string; total: number; count: number };
export type UsersGrowthPoint = { date: string; count: number };

export type TopLesson = {
  lessonId: number;
  titleUz: string;
  titleRu: string;
  categoryTitleUz?: string;
  categoryTitleRu?: string;
  progressCount: number;
  completedCount: number;
};

export type TopBook = {
  bookId: number;
  titleUz: string;
  titleRu: string;
  /** everyone who has the book, free ones too */
  purchaseCount: number;
  /** paid ones only */
  salesCount: number;
};

export type SubscriptionByPlan = {
  planId: number;
  titleUz: string;
  titleRu: string;
  activeCount: number;
  totalCount: number;
  revenue: number;
};

export type NotificationsSummary = {
  total: number;
  unread: number;
  byType: { type: NotificationType; total: number; unread: number }[];
};

// ============================================================================
// Auth
// ============================================================================

export type AuthPayload = {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  user: User;
};

// ─── Bilim (coaching knowledge, admin-managed) ─────────────────────────────
export type Loc = { uz: string; ru: string };

export type CoachingTipRow = {
  id: number;
  key?: string | null;
  category: string; // method | game | kids | physical | pro
  sourceKey?: string | null;
  titleUz: string;
  titleRu: string;
  bodyUz: string;
  bodyRu: string;
  cues?: Loc[] | null;
  sortOrder: number;
  isActive: boolean;
};

export type StageData = {
  profile: Loc[];
  focus: { technical: Loc[]; tactical: Loc[]; physical: Loc[]; mental: Loc[] };
  formats: Loc[];
  session: Loc;
  coachDo: Loc[];
  coachAvoid: Loc[];
  heading: Loc;
  sources: string[];
};

export type BilimStageRow = {
  id: number;
  key?: string | null;
  ages: string;
  titleUz: string;
  titleRu: string;
  goalUz: string;
  goalRu: string;
  data: StageData;
  sortOrder: number;
  isActive: boolean;
};

export type BilimPrincipleRow = {
  id: number;
  key?: string | null;
  titleUz: string;
  titleRu: string;
  ideaUz: string;
  ideaRu: string;
  tips?: Loc[] | null;
  sources?: string[] | null;
  sortOrder: number;
  isActive: boolean;
};

export type BilimSourceRow = {
  id: number;
  key: string;
  title: string;
  author: string;
  sortOrder: number;
};

export type BilimAll = {
  tips: CoachingTipRow[];
  stages: BilimStageRow[];
  principles: BilimPrincipleRow[];
  sources: BilimSourceRow[];
};

/* ---------- Murabbiy module (Pro Football): ready plans and season programmes ---------- */

export type PlanPhases = { warm: string[]; main: string[]; cool: string[] };

/** PF ready plan object (stored in PlanTemplate.data). */
export type PlanTemplateData = {
  id?: string;
  ages?: string;
  group?: string;
  source?: string;
  title: TextPair;
  focus?: TextPair;
  phases: PlanPhases;
};

export type SeasonUnitKind = "prep" | "comp" | "trans" | "block" | "week" | "break";

export type SeasonUnit = {
  id: string;
  kind: SeasonUnitKind;
  title: TextPair;
  /** what the week or block works on */
  focus?: TextPair;
  /** default length in weeks */
  weeks: number;
  /** ready plan keys that are this exact week of the book */
  tpl?: string[];
};

/** PF season programme object (stored in SeasonProgram.data). */
export type SeasonProgramData = {
  id?: string;
  ages?: string;
  source?: string;
  title: TextPair;
  summary?: TextPair;
  /** sessions a week as the book gives it, e.g. "3 + o'yin / 3 + игра" */
  perWeek?: string;
  minutes?: string;
  /** month the book's year starts in (0 = January) */
  startMonth: number;
  rules?: TextPair[];
  units: SeasonUnit[];
  blockWeeks?: number[];
  canRepeat?: boolean;
  months?: Record<string, unknown>[];
  year?: { label: TextPair; v: number }[];
};

export type MurabbiyContentRow<D> = {
  id: number;
  key: string;
  ages: string;
  data: D;
  isFree: boolean;
  isActive: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
};
export type PlanTemplateRow = MurabbiyContentRow<PlanTemplateData>;
export type SeasonProgramRow = MurabbiyContentRow<SeasonProgramData>;


/** One change made by an admin: the names of the sent fields, never their values. */
export type AuditLogRow = {
  id: number;
  method: string;
  route: string;
  target: string | null;
  fields: string[];
  createdAt: string;
  user: {
    id: number;
    firstName: string | null;
    lastName: string | null;
    email: string | null;
    phone: string;
  } | null;
};
