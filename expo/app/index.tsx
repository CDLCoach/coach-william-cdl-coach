import { useRouter } from "expo-router";
import {
  ArrowDown,
  ArrowRight,
  ChevronRight,
  ClipboardCheck,
  Coffee,
  Info,
  Lock,
  type LucideIcon,
  ShieldCheck,
  Sparkles,
  Truck,
} from "lucide-react-native";
import React, { useCallback, useMemo, useState } from "react";
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import {
  appBrand,
  appSubtitle,
  randomCornerMessage,
} from "@/constants/coach-william";
import {
  airBrakeMeta,
  inspectionSections,
  practiceMeta,
  pressureChallengeMeta,
} from "@/constants/inspections";
import { isProSection, useProAccess } from "@/constants/pro-access";
import { theme } from "@/constants/theme";
import { useWalkthrough } from "@/constants/walkthrough";

// ── Types ────────────────────────────────────────────────────────────────────

type MenuEntry = {
  id: string;
  title: string;
  subtitle: string;
  icon: LucideIcon;
  route: string;
  accent: string;
  isPro: boolean;
};

// ── Section lookup helpers ────────────────────────────────────────────────────

function findSection(id: string) {
  return inspectionSections.find((s) => s.id === id);
}

function inspectionEntry(id: string, accent: string): MenuEntry | null {
  const s = findSection(id);
  if (!s) return null;
  return {
    id: s.id,
    title: s.title,
    subtitle: s.subtitle,
    icon: s.icon,
    route: `/inspection/${s.id}`,
    accent,
    isPro: isProSection(s.id),
  };
}

// ── FREE sections — START HERE ────────────────────────────────────────────────

function buildFreeEntries(): MenuEntry[] {
  const entries: MenuEntry[] = [];

  // 1. In-Cab Inspection
  const inCab = inspectionEntry("in-cab", theme.colors.amber);
  if (inCab) entries.push(inCab);

  // 2. Air Brake Test
  entries.push({
    id: airBrakeMeta.id,
    title: "Air Brake Test",
    subtitle: airBrakeMeta.subtitle,
    icon: airBrakeMeta.icon,
    route: "/air-brake",
    accent: theme.colors.blue,
    isPro: false,
  });

  // 3. CDL Numbers to Remember
  const cdlNumbers = inspectionEntry("cdl-numbers", theme.colors.green);
  if (cdlNumbers) entries.push(cdlNumbers);

  // 4. Mock Test
  entries.push({
    id: "mock-test",
    title: "Mock Test",
    subtitle: "Full simulated air brake check",
    icon: ClipboardCheck,
    route: "/air-brake?mode=mock",
    accent: theme.colors.blue,
    isPro: false,
  });

  return entries;
}

// ── PRO sections — UNLOCK COACH WILLIAM PRO ───────────────────────────────────
// Ordered to match the real CDL Pre-Trip Inspection sequence.

function buildProEntries(): MenuEntry[] {
  const entries: MenuEntry[] = [];

  const proIds = [
    "service-brake",
    "parking-brake-tug",
    "light-ops",
    "front",
    "passenger-side-engine",
    "engine",
    "driver-side",
    "back",
    "coupling",
    "trailer",
  ];

  for (const id of proIds) {
    const entry = inspectionEntry(id, theme.colors.amber);
    if (entry) entries.push(entry);
  }

  // Practice Test
  entries.push({
    id: practiceMeta.id,
    title: practiceMeta.title,
    subtitle: practiceMeta.subtitle,
    icon: practiceMeta.icon,
    route: "/practice",
    accent: theme.colors.green,
    isPro: isProSection(practiceMeta.id),
  });

  // Pressure Challenge
  entries.push({
    id: pressureChallengeMeta.id,
    title: pressureChallengeMeta.title,
    subtitle: pressureChallengeMeta.subtitle,
    icon: pressureChallengeMeta.icon,
    route: "/pressure-challenge",
    accent: theme.colors.red,
    isPro: isProSection(pressureChallengeMeta.id),
  });

  return entries;
}

const FREE_ENTRIES = buildFreeEntries();
const PRO_ENTRIES = buildProEntries();

// ── Menu Card Component ───────────────────────────────────────────────────────

function MenuCard({ entry, isPro }: { entry: MenuEntry; isPro: boolean }) {
  const router = useRouter();
  const Icon = entry.icon;
  const locked = entry.isPro && !isPro;
  const onPress = useCallback(() => {
    if (locked) {
      router.push(`/pro?returnTo=${encodeURIComponent(entry.route)}` as never);
      return;
    }
    router.push(entry.route as never);
  }, [router, entry.route, locked]);

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${entry.title}, ${
        locked ? "locked, PRO" : entry.isPro ? "PRO" : "free"
      }`}
      accessibilityHint={entry.subtitle}
      style={({ pressed }) => [
        styles.tile,
        locked && styles.tileLocked,
        pressed && styles.cardPressed,
      ]}
      testID={`menu-${entry.id}`}
    >
      <View style={styles.tileTop}>
        <View
          style={[styles.iconWrap, { backgroundColor: entry.accent + "22" }]}
        >
          <Icon color={entry.accent} size={22} strokeWidth={2.2} />
        </View>
        <View style={[styles.tag, entry.isPro ? styles.tagPro : styles.tagFree]}>
          {locked && (
            <Lock color={theme.colors.blue} size={12} strokeWidth={2.6} />
          )}
          <Text
            style={[
              styles.tagText,
              { color: entry.isPro ? theme.colors.blue : theme.colors.green },
            ]}
          >
            {entry.isPro ? "PRO" : "FREE"}
          </Text>
        </View>
      </View>
      <Text style={styles.tileTitle}>{entry.title}</Text>
    </Pressable>
  );
}

// ── Home Screen ───────────────────────────────────────────────────────────────

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { isPro } = useProAccess();
  const { hasSeenWalkthrough, loaded: walkthroughLoaded } = useWalkthrough();
  const [showWelcome, setShowWelcome] = useState(true);
  const cornerMsg = useMemo(() => randomCornerMessage(), []);

  /** Dismisses the welcome banner and shows the Getting Started walkthrough
   *  for first-time users. Repeat users simply continue to training. */
  const handleGetStarted = useCallback(() => {
    setShowWelcome(false);
    if (!walkthroughLoaded || !hasSeenWalkthrough) {
      router.push("/walkthrough" as never);
    }
  }, [walkthroughLoaded, hasSeenWalkthrough, router]);

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          {
            paddingTop: insets.top + theme.spacing.lg,
            paddingBottom: insets.bottom + 40,
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* ── Welcome Banner ── */}
        <View style={styles.welcomeBanner}>
          <View style={styles.welcomeRow}>
            <View style={styles.welcomeIconWrap}>
              <Truck color={theme.colors.amber} size={22} strokeWidth={2.2} />
            </View>
            <View style={styles.welcomeTextWrap}>
              <Text style={styles.welcomeBannerTitle}>
                Your Journey Begins Here
              </Text>
              <Text style={styles.welcomeBannerSlogan}>
                Train Smart. Stay Confident. Pass Your CDL.
              </Text>
            </View>
          </View>
          <Text style={styles.welcomeBannerSystem}>
            Built on Coach William&apos;s Focused Learning System™
          </Text>

          {showWelcome && (
            <Pressable
              onPress={handleGetStarted}
              style={({ pressed }) => [
                styles.welcomeBeginBtn,
                pressed && styles.cardPressed,
              ]}
              testID="lets-get-started"
            >
              <Text style={styles.welcomeBeginText}>Let&apos;s Get Started</Text>
              <ArrowRight
                color={theme.colors.background}
                size={18}
                strokeWidth={2.5}
              />
            </Pressable>
          )}
        </View>

        {/* ── Brand Header ── */}
        <View style={styles.header}>
          <View style={styles.badge}>
            <ShieldCheck
              color={theme.colors.amber}
              size={14}
              strokeWidth={2.4}
            />
            <Text style={styles.badgeText}>CDL PREP</Text>
          </View>
          <Text style={styles.title}>{appBrand}</Text>
          <Text style={styles.subtitle}>{appSubtitle}</Text>
        </View>

        {/* ── SECTION 1: FREE lessons ── */}
        <View style={styles.startHeading} accessibilityRole="header">
          <Text style={styles.sectionTitle}>Start Below</Text>
          <ArrowDown color={theme.colors.amber} size={22} strokeWidth={2.6} />
        </View>
        <Text style={styles.sectionSubtitle}>
          Master the fundamentals before moving on to the complete CDL
          inspection.
        </Text>
        <View style={styles.grid}>
          {FREE_ENTRIES.map((entry) => (
            <MenuCard key={entry.id} entry={entry} isPro={isPro} />
          ))}
        </View>

        {/* ── SECTION 2: PRO lessons ── */}
        <View style={styles.proSection}>
          <Pressable
            onPress={() => router.push("/pro")}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.proUpgradeCard,
              pressed && styles.cardPressed,
            ]}
            testID="menu-pro"
          >
            <Sparkles color={theme.colors.blue} size={22} strokeWidth={2.4} />
            <View style={styles.proUpgradeTextWrap}>
              <Text style={styles.proUpgradeTitle}>
                {isPro ? "Coach William PRO Active" : "Unlock Coach William PRO"}
              </Text>
              <Text style={styles.proUpgradeSubtitle}>
                {isPro
                  ? "All lessons unlocked — enjoy!"
                  : "One-time purchase · $9.99 · Own it forever"}
              </Text>
            </View>
            <ChevronRight color={theme.colors.blue} size={20} />
          </Pressable>
          <Text style={styles.sectionSubtitle}>
            Continue your CDL journey with the complete inspection training
            system.
          </Text>
          <View style={styles.grid}>
            {PRO_ENTRIES.map((entry) => (
              <MenuCard key={entry.id} entry={entry} isPro={isPro} />
            ))}
          </View>
        </View>

        {/* ── About ── */}
        <Pressable
          onPress={() => router.push("/about")}
          style={({ pressed }) => [styles.aboutRow, pressed && styles.cardPressed]}
          testID="menu-about"
        >
          <Info color={theme.colors.textMuted} size={20} />
          <Text style={styles.aboutText}>About this app</Text>
          <ChevronRight color={theme.colors.textFaint} size={20} />
        </Pressable>

        {/* ── Coach William's Corner ── */}
        <View style={styles.cornerCard}>
          <View style={styles.cornerHeader}>
            <Coffee color={theme.colors.amber} size={16} strokeWidth={2.2} />
            <Text style={styles.cornerBadge}>Coach William&apos;s Corner</Text>
          </View>
          <Text style={styles.cornerText}>"{cornerMsg}"</Text>
        </View>

        <Text style={styles.footerText}>
          Helping students build confidence one step at a time.
        </Text>
      </ScrollView>
    </View>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  scroll: {
    paddingHorizontal: theme.spacing.md,
  },

  // ── Welcome Banner ──
  welcomeBanner: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.md,
    padding: 14,
    borderWidth: 1,
    borderColor: theme.colors.amberDark,
    marginBottom: theme.spacing.md,
    gap: theme.spacing.sm,
  },
  welcomeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  welcomeIconWrap: {
    width: 44,
    height: 44,
    borderRadius: theme.radius.pill,
    backgroundColor: theme.colors.amberSoft,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1.5,
    borderColor: theme.colors.amber,
  },
  welcomeTextWrap: {
    flex: 1,
  },
  welcomeBannerTitle: {
    color: theme.colors.amber,
    fontSize: 18,
    fontWeight: "800",
    marginBottom: 2,
  },
  welcomeBannerSlogan: {
    color: theme.colors.text,
    fontSize: 13,
    fontWeight: "700",
    lineHeight: 18,
  },
  welcomeBannerSystem: {
    color: theme.colors.amber,
    fontSize: 12,
    fontWeight: "600",
  },
  welcomeBeginBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: theme.colors.amber,
    borderRadius: theme.radius.sm,
    minHeight: 46,
  },
  welcomeBeginText: {
    color: theme.colors.background,
    fontSize: 16,
    fontWeight: "800",
  },

  // ── Header ──
  header: {
    marginBottom: theme.spacing.md,
  },
  badge: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 5,
    backgroundColor: theme.colors.amberSoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: theme.radius.pill,
    marginBottom: 6,
  },
  badgeText: {
    color: theme.colors.amber,
    fontWeight: "800",
    fontSize: 11,
    letterSpacing: 1.2,
  },
  title: {
    color: theme.colors.text,
    fontSize: 24,
    fontWeight: "900",
    letterSpacing: -0.3,
  },
  subtitle: {
    color: theme.colors.textMuted,
    fontSize: 14,
    lineHeight: 20,
    marginTop: 2,
  },

  // ── Section headings ──
  startHeading: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginBottom: 4,
  },
  sectionTitle: {
    color: theme.colors.text,
    fontSize: 20,
    fontWeight: "800",
  },
  sectionSubtitle: {
    color: theme.colors.textMuted,
    fontSize: 13,
    lineHeight: 18,
    textAlign: "center",
    marginBottom: 12,
  },

  // ── PRO ──
  proSection: {
    marginTop: theme.spacing.lg,
  },
  proUpgradeCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: 60,
    backgroundColor: theme.colors.blueSoft,
    borderRadius: theme.radius.md,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderWidth: 1.5,
    borderColor: theme.colors.blue,
    marginBottom: 10,
  },
  proUpgradeTextWrap: {
    flex: 1,
  },
  proUpgradeTitle: {
    color: theme.colors.blue,
    fontSize: 16,
    fontWeight: "800",
  },
  proUpgradeSubtitle: {
    color: theme.colors.textMuted,
    fontSize: 12,
    marginTop: 2,
  },

  // ── Lesson grid ──
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: 10,
  },
  tile: {
    width: "48.5%",
    minHeight: 104,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.md,
    padding: 12,
    borderWidth: 1,
    borderColor: theme.colors.border,
    gap: 10,
  },
  tileLocked: {
    borderColor: theme.colors.blue,
  },
  tileTop: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
  },
  iconWrap: {
    width: 38,
    height: 38,
    borderRadius: theme.radius.sm,
    alignItems: "center",
    justifyContent: "center",
  },
  tag: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: theme.radius.pill,
  },
  tagFree: {
    backgroundColor: theme.colors.greenSoft,
  },
  tagPro: {
    backgroundColor: theme.colors.blueSoft,
  },
  tagText: {
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 0.6,
  },
  tileTitle: {
    color: theme.colors.text,
    fontSize: 15,
    lineHeight: 20,
    fontWeight: "700",
  },
  cardPressed: {
    opacity: 0.7,
    transform: [{ scale: 0.985 }],
  },

  // ── About ──
  aboutRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing.sm,
    backgroundColor: theme.colors.surfaceAlt,
    borderRadius: theme.radius.md,
    paddingVertical: 16,
    paddingHorizontal: theme.spacing.md,
    marginTop: theme.spacing.lg,
    ...Platform.select({ web: { cursor: "pointer" as const }, default: {} }),
  },
  aboutText: {
    flex: 1,
    color: theme.colors.text,
    fontSize: 16,
    fontWeight: "700",
  },

  // ── Coach William's Corner ──
  cornerCard: {
    backgroundColor: theme.colors.amberSoft,
    borderRadius: theme.radius.md,
    padding: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.amberDark,
    marginTop: theme.spacing.lg,
  },
  cornerHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 10,
  },
  cornerBadge: {
    color: theme.colors.amber,
    fontSize: 13,
    fontWeight: "800",
    textTransform: "uppercase",
    letterSpacing: 0.6,
  },
  cornerText: {
    color: theme.colors.amber,
    fontSize: 15,
    fontWeight: "600",
    fontStyle: "italic",
    lineHeight: 23,
  },

  // ── Footer ──
  footerText: {
    color: theme.colors.textFaint,
    fontSize: 14,
    fontWeight: "600",
    textAlign: "center",
    marginTop: theme.spacing.lg,
    marginBottom: 4,
  },
});
