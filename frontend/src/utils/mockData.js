import { format, subDays } from "date-fns";

const todayKey = () => format(new Date(), "yyyy-MM-dd");

export const mockUser = {
    _id: "u_alex",
    name: "Alex Rivera",
    email: "alex@example.com",
    avatar: "A",
    morningMotivation: true,
};

let nextHabitId = 1;
const habit = (overrides) => ({
    _id: `h_${nextHabitId++}`,
    userId: mockUser._id,
    description: "",
    frequency: "daily",
    targetDays: 7,
    isArchived: false,
    order: nextHabitId,
    createdAt: subDays(new Date(), 89).toISOString(),
    updatedAt: subDays(new Date(), 89).toISOString(),
    ...overrides,
});

export const mockHabits = [
    habit({
        name: "Drink 2L Of Water",
        description: "Stay Hydrated Throughout The Day.",
        category: "Health",
        color: "#0ea5e9",
        icon: "💧",
        order: 0,
        _streakProb: 0.95,
    }),
    habit({
        name: "Morning Run",
        description: "30-Minute Run Before Breakfast.",
        category: "Fitness",
        targetDays: 5,
        color: "#ef4444",
        icon: "🏃",
        order: 1,
        _streakProb: 0.7,
        _pattern: "weekdays",
        _brokeAt: 20,
    }),
    habit({
        name: "Read 20 Minutes",
        description: "Fiction Or Non-Fiction, No Phone.",
        category: "Learning",
        color: "#6366f1",
        icon: "📚",
        order: 2,
        _streakProb: 0.82,
    }),
    habit({
        name: "Meditate",
        description: "10 Minutes Of Breath-Focused Meditation.",
        category: "Mindfulness",
        color: "#8b5cf6",
        icon: "🧘",
        order: 3,
        _streakProb: 0.6,
    }),
    habit({
        name: "Journal",
        description: "Write 3 Things I'm Grateful For.",
        category: "Mindfulness",
        targetDays: 5,
        color: "#ec4899",
        icon: "✍️",
        order: 4,
        _streakProb: 0.75,
        _pattern: "dropoff",
    }),
    habit({
        name: "Strength Training",
        description: "Push/Pull/Legs Split.",
        category: "Fitness",
        frequency: "weekly",
        targetDays: 3,
        color: "#f59e0b",
        icon: "💪",
        order: 5,
        _streakProb: 0.55,
        _pattern: "weekdays",
    }),
    habit({
        name: "Side Project — 1Hr",
        description: "Ship Something Small Every Day.",
        category: "Productivity",
        targetDays: 6,
        color: "#14b8a6",
        icon: "🎯",
        order: 6,
        _streakProb: 0.78,
    }),
];

const buildLogs = () => {
    const logs = [];
    const today = new Date();
    for (const h of mockHabits) {
        for (let i = 0; i < 90; i++) {
            const d = subDays(today, i);
            const dow = d.getDay();
            const key = format(d, "yyyy-MM-dd");
            let p = h._streakProb;
            if (h._pattern === "weekdays" && (dow === 0 || dow === 6))
                p *= 0.35;
            if (h._pattern === "dropoff" && i < 14) p *= 0.25;
            if (h._brokeAt && i >= h._brokeAt - 2 && i <= h._brokeAt + 2)
                continue;

            const seed = Math.sin(i * 9301 + h.name.length * 49297) * 233280;
            const rnd = seed - Math.floor(seed);
            if (rnd < p) {
                logs.push({
                    _id: `l_${h._id}_${key}`,
                    userId: mockUser._id,
                    habitId: h._id,
                    completedDate: key,
                });
            }
        }
    }

    const today_ = todayKey();
    for (let i = 0; i < 4; i++) {
        const h = mockHabits[i];
        if (
            !logs.some((l) => l.habitId === h._id && l.completedDate === today_)
        ) {
            logs.push({
                _id: `l_${h._id}_${today_}`,
                userId: mockUser._id,
                habitId: h._id,
                completedDate: today_,
            });
        }
    }
    return logs;
};

export const mockLogs = buildLogs();

export const mockAI = {
    weeklyReport: `Big Week For Hydration — You Hit **Drink 2L Of Water** Every Single Day, Which Is A Real Anchor Habit Forming.

Your **Morning Runs** Slipped To 3/5 On Weekdays — You're Strongest Mon–Wed And Tend To Lose Momentum Mid-Week. Reading And Side-Project Work Both Held Steady Around 5/7 Days.

One Pattern Worth Noting: Weekend Completions Across The Board Dropped About 30%. That's Normal, But If You Want To Keep The Streaks Alive, Try Setting One Tiny Weekend Version Of Each Habit (A 5-Minute Walk Instead Of A Full Run, For Example).

Overall This Was A Strong Week. The Fact That Water Is Now Automatic Frees Up Willpower To Focus On The Trickier Ones. Proud Of You — Keep Going.`,
    recovery: `You Had A Great Run With **Morning Run** — 14 Days At One Point. Broken Streaks Are Part Of The Journey, Not The End Of It.

**Day 1:** No Pressure. Lace Up Your Shoes And Do A 10-Minute Walk-Jog. The Goal Isn't Pace, It's Just Showing Up.

**Day 2:** 20 Minutes At An Easy Pace. Pick A Route You Actually Like.

**Day 3:** Back To Your Usual 30-Minute Run. By Now The Inertia Has Flipped.

Most Streaks Don't Break Because Of Motivation — They Break Because Of Friction. Try Laying Out Your Shoes The Night Before. Small Setup, Big Payoff.`,
    morning: `Good Morning, Alex! You're Sitting On A **12-Day Water Streak** — Keep That Going, It's The Easiest Win Of Your Day. 💧 One Small Nudge: Your **Journal** Habit Needs A Few Minutes Today To Keep Momentum. You've Got This.`,
    chat: {
        default:
            "Hi — Ask Me Anything About Your Habit Data. I Have Your Last 30 Days Loaded As Context.",
        "Which Day Of The Week Am I Most Consistent?":
            "Looking At The Past 30 Days, **Monday** Is Your Strongest Day — Averaging 5.2 Completions Per Monday. **Sunday** Is The Weakest At 2.8. The Dip Starts On Friday And Bottoms Out On Sunday.",
        "What Is My Best Performing Category?":
            "**Health** Is Your Top Category With 52 Completions In The Last 30 Days, Driven Mostly By *Drink 2L Water*. **Mindfulness** Is The Weakest At 28 Completions — *Journal* In Particular Has Slipped Recently.",
        "Why Do I Keep Failing My Exercise Habit?":
            "Your **Morning Run** Habit Is At 19/30 In The Last 30 Days. The Pattern Is Clear: Weekdays Are 80% Strong, Weekends Drop To 35%. The Breaks Tend To Start On Saturday And Don't Recover Until Monday. A Weekend-Friendly Alternative (Like A Short Walk) Might Keep The Streak Alive.",
    },
    suggestions: [
        {
            name: "5-Minute Morning Stretch",
            description: "Loosen Up Before The Day Starts.",
            frequency: "Daily",
            category: "Health",
            icon: "🧘",
            reason: "Pairs Naturally With Your Existing Morning Habits And Takes Almost No Willpower.",
        },
        {
            name: "No Screens For The First 30 Minutes",
            description: "Start The Morning Offline.",
            frequency: "Daily",
            category: "Mindfulness",
            icon: "😴",
            reason: "Helps Your Meditation Habit Stick And Reduces Decision Fatigue Early In The Day.",
        },
        {
            name: "Weekly Long Walk",
            description: "60–90 Minutes Outdoors On Sunday.",
            frequency: "Weekly",
            category: "Fitness",
            icon: "🚶",
            reason: "Gives You A Low-Friction Movement Habit On Weekends When Your Run Consistency Drops.",
        },
    ],
};
