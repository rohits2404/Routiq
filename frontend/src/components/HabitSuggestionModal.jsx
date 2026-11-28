import { useState } from "react";
import { Sparkles, Check, RefreshCw } from "lucide-react";
import { Modal } from "./Modal.jsx";
import api from "../api/axios.js";

export function HabitSuggestionModal({ open, onClose, onAccept }) {
    const [step, setStep] = useState(0);
    const [goals, setGoals] = useState("");
    const [productiveTime, setProductiveTime] = useState("");
    const [struggles, setStruggles] = useState("");
    const [suggestions, setSuggestions] = useState([]);
    const [loading, setLoading] = useState(false);
    const [added, setAdded] = useState({});

    const reset = () => {
        setStep(0);
        setGoals("");
        setProductiveTime("");
        setStruggles("");
        setSuggestions([]);
        setAdded({});
    };

    const close = () => {
        reset();
        onClose();
    };

    const submit = async () => {
        setLoading(true);
        try {
            const res = await api.post("/ai/suggest-habits", {
                goals,
                productiveTime,
                struggles,
            });
            setSuggestions(res.data.suggestions || []);
            setStep(3);
        } finally {
            setLoading(false);
        }
    };

    const accept = async (s, idx) => {
        await onAccept(s);
        setAdded((a) => ({ ...a, [idx]: true }));
    };

    return (
        <Modal
            open={open}
            onClose={close}
            title="AI Habit Suggestions"
            maxWidth="max-w-xl"
        >
            {step === 0 && (
                <div className="space-y-4">
                    <div className="text-sm text-soft">
                        Answer 3 Quick Questions And I'll Suggest 3 Personalised
                        Habits.
                    </div>
                    <div>
                        <label className="label">
                            What Are Your Goals Right Now?
                        </label>
                        <textarea
                            className="input resize-none"
                            rows={3}
                            placeholder="e.g. Get Fitter, Read More, Reduce Phone Time..."
                            value={goals}
                            onChange={(e) => setGoals(e.target.value)}
                            autoFocus
                        />
                    </div>
                    <div className="flex justify-end gap-2">
                        <button className="btn-secondary" onClick={close}>
                            Cancel
                        </button>
                        <button
                            className="btn-primary"
                            onClick={() => setStep(1)}
                            disabled={!goals.trim()}
                        >
                            Next
                        </button>
                    </div>
                </div>
            )}

            {step === 1 && (
                <div className="space-y-4">
                    <div>
                        <label className="label">
                            When Are You Most Productive During The Day?
                        </label>
                        <textarea
                            className="input resize-none"
                            rows={3}
                            placeholder="e.g. Early Morning, Late Evenings..."
                            value={productiveTime}
                            onChange={(e) => setProductiveTime(e.target.value)}
                            autoFocus
                        />
                    </div>
                    <div className="flex justify-between gap-2">
                        <button
                            className="btn-ghost"
                            onClick={() => setStep(0)}
                        >
                            Back
                        </button>
                        <button
                            className="btn-primary"
                            onClick={() => setStep(2)}
                            disabled={!productiveTime.trim()}
                        >
                            Next
                        </button>
                    </div>
                </div>
            )}

            {step === 2 && (
                <div className="space-y-4">
                    <div>
                        <label className="label">
                            What Habits Have You Struggled With?
                        </label>
                        <textarea
                            className="input resize-none"
                            rows={3}
                            placeholder="e.g. Gym In The Morning, Journaling At Night..."
                            value={struggles}
                            onChange={(e) => setStruggles(e.target.value)}
                            autoFocus
                        />
                    </div>
                    <div className="flex justify-between gap-2">
                        <button
                            className="btn-ghost"
                            onClick={() => setStep(1)}
                        >
                            Back
                        </button>
                        <button
                            className="btn-primary"
                            onClick={submit}
                            disabled={loading || !struggles.trim()}
                        >
                            {loading ? (
                                <>
                                    <RefreshCw
                                        size={14}
                                        className="animate-spin"
                                    />
                                    Thinking...
                                </>
                            ) : (
                                <>
                                    <Sparkles size={14} />
                                    Get Suggestions
                                </>
                            )}
                        </button>
                    </div>
                </div>
            )}

            {step === 3 && (
                <div className="space-y-3">
                    {suggestions.length === 0 && (
                        <div className="text-sm text-muted">
                            No Suggestions Returned. Try Again.
                        </div>
                    )}
                    {suggestions.map((s, i) => (
                        <div key={i} className="glass rounded-xl p-4">
                            <div className="flex items-center gap-2 mb-1 flex-wrap">
                                <span className="text-xl">{s.icon}</span>
                                <div className="font-medium">{s.name}</div>
                                <span className="chip">{s.category}</span>
                                <span className="chip">{s.frequency}</span>
                            </div>
                            <div className="text-sm text-soft">
                                {s.description}
                            </div>
                            {s.reason && (
                                <div className="text-xs text-brand-700 dark:text-brand-300 mt-2 bg-brand-500/10 rounded-lg px-2 py-1.5">
                                    Why: {s.reason}
                                </div>
                            )}
                            <div className="mt-3 flex justify-end">
                                {added[i] ? (
                                    <div className="text-sm text-emerald-500 flex items-center gap-1">
                                        <Check size={14} />
                                        Added
                                    </div>
                                ) : (
                                    <button
                                        className="btn-primary"
                                        onClick={() => accept(s, i)}
                                    >
                                        Add This Habit
                                    </button>
                                )}
                            </div>
                        </div>
                    ))}
                    <div className="flex justify-end">
                        <button className="btn-secondary" onClick={close}>
                            Done
                        </button>
                    </div>
                </div>
            )}
        </Modal>
    );
}
