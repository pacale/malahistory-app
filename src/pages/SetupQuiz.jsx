import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import { useCategories } from '../hooks/useCategories'
import { supabase } from '../lib/supabaseClient'

export default function SetupQuiz() {
    const navigate = useNavigate()
    const { categories, loading } = useCategories()

    // Core Config
    const [gameMode, setGameMode] = useState('single') // single, multi
    const [difficulty, setDifficulty] = useState('medium') // easy, medium, hard, suicide
    const [selectedMain, setSelectedMain] = useState(null)
    const [selectedSub, setSelectedSub] = useState("ALL")

    // Time Config
    const [timeMode, setTimeMode] = useState('infinite') // timed, infinite
    const [customTime, setCustomTime] = useState(10) // Seconds per question

    // Question Limit
    const [qLimit, setQLimit] = useState(10)
    const [maxQuestions, setMaxQuestions] = useState(0)
    const [checkingCount, setCheckingCount] = useState(false)

    // Derived Sub-cats
    const subCategories = selectedMain ? ["ALL", ...(categories[selectedMain] || [])] : []

    // Check count when filters change
    useEffect(() => {
        async function checkCount() {
            setCheckingCount(true)
            try {
                let query = supabase.from('historical_events').select('*', { count: 'exact', head: true })

                if (selectedMain) query = query.eq('main_category', selectedMain)
                if (selectedSub && selectedSub !== "ALL") query = query.eq('sub_category', selectedSub)

                const { count, error } = await query
                if (error) throw error
                setMaxQuestions(count || 0)
                if (qLimit > count) setQLimit(count > 0 ? count : 5)
            } catch (err) {
                console.error("Count check failed", err)
            } finally {
                setCheckingCount(false)
            }
        }
        checkCount()
    }, [selectedMain, selectedSub])

    const handleStart = () => {
        // Mode logic: 
        // If single -> 'custom' (since we are setting limits etc)
        // If multi -> 'multi'
        const targetMode = gameMode === 'multi' ? 'multi' : 'custom'
        const route = gameMode === 'multi' ? '/pass-play' : '/quiz'

        navigate(route, {
            state: {
                mode: targetMode,
                mode: targetMode,
                config: {
                    difficulty,
                    mainCat: selectedMain,
                    subCat: selectedSub,
                    limit: qLimit,
                    timeMode: timeMode,
                    customTime: customTime
                }
            }
        })
    }

    if (loading) return <div className="text-center font-mono animate-pulse mt-20">INIZIALIZZAZIONE MODULI...</div>

    return (
        <div className="w-full max-w-md mx-auto p-4 space-y-8 pb-20">
            <motion.div
                initial={{ y: -20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                className="border-b-4 border-primary pb-4"
            >
                <h1 className="text-4xl font-black uppercase tracking-tighter">CONFIGURAZIONE MISSIONE</h1>
                <p className="font-mono text-xs uppercase text-muted-foreground">IMPOSTA I PARAMETRI</p>
            </motion.div>

            <div className="space-y-8">
                {/* 1. PLAYERS */}
                <Section title="01. GIOCATORI E MODALITÀ">
                    <div className="grid grid-cols-2 gap-2">
                        <OptionBtn
                            active={gameMode === 'single'}
                            onClick={() => setGameMode('single')}
                            label="AGENTE SINGOLO"
                            sub="MISSIONE IN SOLITARIA"
                        />
                        <OptionBtn
                            active={gameMode === 'multi'}
                            onClick={() => setGameMode('multi')}
                            label="VERSUS"
                            sub="2 GIOCATORI LOCALI"
                        />
                    </div>
                </Section>

                {/* 1b. DIFFICULTY */}
                <Section title="01b. LIVELLO MINACCIA">
                    <div className="grid grid-cols-2 gap-2">
                        {['easy', 'medium', 'hard', 'suicide'].map(lv => (
                            <button
                                key={lv}
                                onClick={() => setDifficulty(lv)}
                                className={`p-4 border-2 font-bold uppercase transition-all text-xs ${difficulty === lv
                                    ? (lv === 'suicide' ? 'bg-destructive text-destructive-foreground border-destructive animate-pulse' : 'bg-primary text-primary-foreground border-primary')
                                    : 'bg-card hover:bg-accent border-muted-foreground/30'}`}
                            >
                                {lv === 'suicide' ? '☠️ SUICIDIO' : lv}
                            </button>
                        ))}
                    </div>
                </Section>

                {/* 2. CATEGORY */}
                <Section title="02. SETTORE OBIETTIVO">
                    <div className="grid grid-cols-2 gap-2 mb-2">
                        {Object.keys(categories).map(cat => (
                            <button
                                key={cat}
                                onClick={() => { setSelectedMain(cat); setSelectedSub("ALL") }}
                                className={`p-4 border-2 font-bold uppercase transition-all text-xs ${selectedMain === cat ? 'bg-primary text-primary-foreground border-primary' : 'bg-card hover:bg-accent border-muted-foreground/30'}`}
                            >
                                {cat}
                            </button>
                        ))}
                    </div>
                    {selectedMain && (
                        <select
                            value={selectedSub}
                            onChange={(e) => setSelectedSub(e.target.value)}
                            className="w-full p-2 bg-card border-2 border-primary font-mono text-xs focus:outline-none uppercase"
                        >
                            {subCategories.map(sub => (
                                <option key={sub} value={sub}>{sub === "ALL" ? "TUTTI" : sub}</option>
                            ))}
                        </select>
                    )}
                </Section>

                {/* 3. TIME CONTROL */}
                <Section title="03. CONTROLLO TEMPO">
                    <div className="flex gap-2 mb-4">
                        <button
                            onClick={() => setTimeMode('timed')}
                            className={`flex-1 p-2 border-2 text-xs font-bold uppercase ${timeMode === 'timed' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground'}`}
                        >
                            A TEMPO
                        </button>
                        <button
                            onClick={() => setTimeMode('infinite')}
                            className={`flex-1 p-2 border-2 text-xs font-bold uppercase ${timeMode === 'infinite' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground'}`}
                        >
                            ILLIMITATO
                        </button>
                    </div>

                    {timeMode === 'timed' && (
                        <div className="space-y-2">
                            <div className="flex justify-between text-xs font-mono uppercase">
                                <span>DURATA PER DOMANDA</span>
                                <span>{customTime}s</span>
                            </div>
                            <input
                                type="range" min="5" max="60" step="5"
                                value={customTime}
                                onChange={(e) => setCustomTime(parseInt(e.target.value))}
                                className="w-full h-2 bg-muted rounded-none appearance-none cursor-pointer accent-primary"
                            />
                        </div>
                    )}
                </Section>

                {/* 4. QUANTITY */}
                <Section title="04. LUNGHEZZA MISSIONE">
                    <div className="flex justify-between items-center mb-2">
                        <span className="text-xs font-mono uppercase text-muted-foreground">TOTALE DOMANDE</span>
                        <span className="font-mono text-xl font-black">{qLimit} <span className="text-xs text-muted-foreground">/ {maxQuestions}</span></span>
                    </div>
                    <input
                        type="range"
                        min="1"
                        max={maxQuestions > 0 ? maxQuestions : 1}
                        value={qLimit}
                        onChange={(e) => setQLimit(parseInt(e.target.value))}
                        disabled={maxQuestions === 0}
                        className="w-full h-2 bg-muted rounded-none appearance-none cursor-pointer accent-primary"
                    />
                </Section>
            </div>

            <motion.button
                onClick={handleStart}
                disabled={maxQuestions === 0}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.95 }}
                className="trap-btn w-full text-xl mt-8 disabled:opacity-50 disabled:cursor-not-allowed"
            >
                INIZIA MISSIONE
            </motion.button>
        </div>
    )
}

function Section({ title, children }) {
    return (
        <div className="space-y-3">
            <h3 className="text-sm font-black uppercase tracking-widest border-b border-dashed border-muted-foreground/30 pb-1">{title}</h3>
            {children}
        </div>
    )
}

function OptionBtn({ active, onClick, label, sub }) {
    return (
        <button
            onClick={onClick}
            className={`p-4 border-2 text-left transition-all ${active ? 'bg-primary text-primary-foreground border-primary shadow-[4px_4px_0px_0px_currentColor]' : 'bg-card border-muted-foreground/30 opacity-60 hover:opacity-100 hover:border-primary'}`}
        >
            <div className="font-black uppercase text-sm">{label}</div>
            <div className="font-mono text-[10px] uppercase opacity-70">{sub}</div>
        </button>
    )
}
