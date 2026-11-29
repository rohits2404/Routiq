import Habit from "../models/Habit.js";
import HabitLog from "../models/HabitLog.js";
import AIInsight from "../models/AIInsight.js";
import {
    chatCompletion,
    parseJSON,
    SYSTEM_PROMPTS,
} from "../service/aiService.js";
import { lastNDays, calcStreak, todayKey } from "../utils/dateHelper.js";

const uniqueDatesForHabit = (logs, habitId) => [
    ...new Set(
        logs
            .filter((l) => String(l.habitId) === String(habitId))
            .map((l) => l.completedDate),
    ),
];

const buildWeeklyContext = async (userId) => {
    const habits = await Habit.find({ userId, isArchived: false });
    const days = lastNDays(7);
    const logs = await HabitLog.find({
        userId,
        completedDate: { $gte: days[0], $lte: days[days.length - 1] },
    });
    const perHabit = habits.map((h) => ({
        name: h.name,
        category: h.category,
        frequency: h.frequency,
        completedDays: uniqueDatesForHabit(logs, h._id).length,
        targetDays: h.targetDays,
    }));
    return { days, perHabit };
};

export const weeklyReport = async (req, res) => {
    try {
        const ctx = await buildWeeklyContext(req.user._id);
        if (!ctx.perHabit.length) {
            return res.json({
                content:
                    "You don't have any active habits yet. Create your first habit to start tracking — I'll generate a weekly report once you have some data.",
            });
        }

        const userMsg = `Here is the user's habit data for the past 7 days (${ctx.days[0]} to ${ctx.days[6]}):\n\n${ctx.perHabit
            .map(
                (h) =>
                    `- ${h.name} (${h.category}, ${h.frequency}): completed ${h.completedDays} of the past 7 days, target ${h.targetDays}/week`,
            )
            .join("\n")}\n\nPlease write the personalised weekly report now.`;

        const { ok, content } = await chatCompletion({
            system: SYSTEM_PROMPTS.weekly,
            user: userMsg,
        });

        if (!ok) return res.status(503).json({ message: content });

        await AIInsight.create({
            userId: req.user._id,
            type: "weekly",
            content,
        });
        res.json({ content });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

const FALLBACK_SUGGESTIONS = [
    {
        name: "10-minute morning walk",
        description: "Start the day with light movement and fresh air.",
        frequency: "daily",
        category: "Fitness",
        icon: "🚶",
        reason: "Low-friction way to build consistency early in the day.",
    },
    {
        name: "Read 5 pages",
        description: "Short daily reading to build a learning routine.",
        frequency: "daily",
        category: "Learning",
        icon: "📚",
        reason: "Compounds into significant knowledge over weeks.",
    },
    {
        name: "2 minutes of mindful breathing",
        description: "Pause and breathe to reset focus and reduce stress.",
        frequency: "daily",
        category: "Mindfulness",
        icon: "🧘",
        reason: "Tiny anchor habit that fits any schedule.",
    },
];

export const suggestHabits = async (req, res) => {
    try {
        const { goals, productiveTime, struggles } = req.body;
        const userMsg = `User goals: ${goals || "not provided"}\nMost productive time: ${productiveTime || "not provided"}\nPast struggles: ${struggles || "not provided"}\n\nSuggest 3 personalised habits now. Return JSON only.`;

        const { ok, content } = await chatCompletion({
            system: SYSTEM_PROMPTS.suggest,
            user: userMsg,
            json: true,
        });

        let suggestions = [];
        if (ok) {
            try {
                const parsed = parseJSON(content);
                suggestions = Array.isArray(parsed.suggestions)
                    ? parsed.suggestions
                    : [];
            } catch {
                suggestions = [];
            }
        }

        if (suggestions.length) {
            await AIInsight.create({
                userId: req.user._id,
                type: "suggestion",
                content: JSON.stringify(suggestions),
                meta: { goals, productiveTime, struggles },
            });
        } else {
            suggestions = FALLBACK_SUGGESTIONS;
        }

        res.json({ suggestions });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

export const recoveryPlan = async (req, res) => {
    try {
        const { habitId } = req.body;
        const habit = await Habit.findOne({
            _id: habitId,
            userId: req.user._id,
        });
        if (!habit) return res.status(404).json({ message: "Habit not found" });

        const logs = await HabitLog.find({
            userId: req.user._id,
            habitId,
        }).sort({ completedDate: -1 });
        const keys = [...new Set(logs.map((l) => l.completedDate))];
        const { current, longest } = calcStreak(keys);

        const userMsg = `Habit: ${habit.name} (${habit.category}).\nDescription: ${habit.description || "none"}.\nCurrent streak: ${current} days. Longest ever: ${longest} days. The user just broke a streak. Write a warm, actionable 3-day recovery plan.`;

        const { ok, content } = await chatCompletion({
            system: SYSTEM_PROMPTS.recovery,
            user: userMsg,
        });

        if (!ok) return res.status(503).json({ message: content });

        await AIInsight.create({
            userId: req.user._id,
            type: "recovery",
            content,
            meta: { habitId },
        });
        res.json({ content });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

export const chatAnalysis = async (req, res) => {
    try {
        const { question } = req.body;
        if (!question) {
            return res.status(400).json({ message: "Question is required" });
        }

        const habits = await Habit.find({
            userId: req.user._id,
            isArchived: false,
        });
        const days = lastNDays(30);
        const logs = await HabitLog.find({
            userId: req.user._id,
            completedDate: { $gte: days[0], $lte: days[days.length - 1] },
        });

        const context = habits
            .map((h) => {
                const dates = uniqueDatesForHabit(logs, h._id);
                const byDow = [0, 0, 0, 0, 0, 0, 0];
                for (const d of dates) {
                    byDow[new Date(d).getDay()] += 1;
                }
                return `- ${h.name} (${h.category}): ${dates.length}/30 in last 30 days, by weekday [Sun,Mon,Tue,Wed,Thu,Fri,Sat]: ${byDow.join(",")}`;
            })
            .join("\n");

        const userMsg = `User question: "${question}"\n\nUser data (last 30 days):\n${context}\n\nAnswer now.`;
        const { ok, content } = await chatCompletion({
            system: SYSTEM_PROMPTS.chat,
            user: userMsg,
        });

        if (!ok) return res.status(503).json({ message: content });

        await AIInsight.create({
            userId: req.user._id,
            type: "chat",
            content,
            meta: { question },
        });
        res.json({ content });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

export const morningMotivation = async (req, res) => {
    try {
        const habits = await Habit.find({
            userId: req.user._id,
            isArchived: false,
        });
        if (!habits.length) {
            return res.json({
                content:
                    "Good morning! Add your first habit today and let's get the momentum started.",
            });
        }

        const days = lastNDays(30);
        const logs = await HabitLog.find({
            userId: req.user._id,
            completedDate: { $gte: days[0], $lte: days[days.length - 1] },
        });

        const ctx = habits
            .map((h) => {
                const hDates = uniqueDatesForHabit(logs, h._id)
                    .sort()
                    .reverse();
                const { current } = calcStreak(hDates);
                return `${h.name}: current streak ${current}`;
            })
            .join("\n");

        const today = todayKey();
        const doneHabitIds = new Set(
            logs
                .filter((l) => l.completedDate === today)
                .map((l) => String(l.habitId)),
        );
        const done = doneHabitIds.size;
        const total = habits.length;

        const userMsg = `Today's habits and streaks:\n${ctx}\n\nDone today: ${done}/${total}. Write the morning message now.`;

        const { ok, content } = await chatCompletion({
            system: SYSTEM_PROMPTS.morning,
            user: userMsg,
            temperature: 0.8,
        });

        if (!ok) return res.status(503).json({ message: content });

        await AIInsight.create({
            userId: req.user._id,
            type: "morning",
            content,
        });
        res.json({ content });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};
