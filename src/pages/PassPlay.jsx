import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useLocation, useNavigate } from 'react-router-dom'
import { useGameLogic } from '../hooks/useGameLogic'
import confetti from 'canvas-confetti'

export default function PassPlay() {
    const location = useLocation()
    const navigate = useNavigate()

    // Parse constraints
    const { mode, config } = location.state || { mode: 'multi', config: {} }

    const difficulty = config?.difficulty || 'medium'

    const {
        currentEvent, options, loading, p1Score, p2Score, currentPlayer,
        handleScoreUpdate, fetchNewQuestion, initSession, error,
        progress, totalQuestions, gameOver, phase, confirmTransition
    } = useGameLogic(difficulty, mode, config?.limit, config?.mainCat, config?.subCat)

    // Config Defaults
    const timeMode = config?.timeMode || 'timed'
    const customTime = config?.customTime || 10

    const [timeLeft, setTimeLeft] = useState(customTime)
    const [selected, setSelected] = useState(null) // { year, isCorrect, eventId }
    const [inputBuffer, setInputBuffer] = useState("") // For Suicide Mode numpad

    // Initial Setup
    useEffect(() => {
        initSession()
    }, [initSession])

    // Derived Selection State (prevents stale render)
    // If we have a selection but it belongs to a different (old) event, treat as null
    const effectiveSelected = (selected && currentEvent && selected.eventId === currentEvent.id) ? selected : null

    // Timer Logic
    useEffect(() => {
        if (loading || effectiveSelected !== null || gameOver || phase !== 'playing' || !currentEvent || timeMode === 'infinite') return

        const timer = setInterval(() => {
            setTimeLeft(prev => {
                if (prev <= 0.1) {
                    clearInterval(timer)
                    return 0
                }
                return prev - 0.1
            })
        }, 100)

        return () => clearInterval(timer)
    }, [loading, effectiveSelected, gameOver, phase, currentEvent, timeMode])

    // Timeout Check
    useEffect(() => {
        if (timeMode === 'timed' && timeLeft === 0 && effectiveSelected === null && !gameOver && phase === 'playing' && currentEvent) {
            handleTimeout()
        }
    }, [timeLeft, effectiveSelected, gameOver, phase, currentEvent])

    // Reset local state for next question
    useEffect(() => {
        if (currentEvent) {
            setTimeLeft(config?.customTime || 10)
            // Use local state setter to clear, though effectiveSelected handles the visual part
            setSelected(null)
            setInputBuffer("")
        }
    }, [currentEvent, phase])

    const handleTimeout = () => {
        if (!currentEvent) return
        setSelected({
            timeout: true,
            isCorrect: false,
            eventId: currentEvent.id,
            correctYear: currentEvent.year,
            details: currentEvent.details
        })
    }

    const handleSelect = (year) => {
        if (effectiveSelected !== null || !currentEvent) return // debounce

        const isCorrect = year === currentEvent.year
        setSelected({
            year,
            isCorrect,
            eventId: currentEvent.id,
            correctYear: currentEvent.year,
            details: currentEvent.details
        })

        if (isCorrect) {
            const timeBonus = timeMode === 'timed' ? Math.floor(timeLeft) : 0
            handleScoreUpdate(10 + timeBonus)

            confetti({
                particleCount: 30,
                spread: 50,
                origin: { x: currentPlayer === 1 ? 0.2 : 0.8, y: 0.6 },
                colors: currentPlayer === 1 ? ['#ff0000', '#ffffff'] : ['#0000ff', '#ffffff'],
                disableForReducedMotion: true
            })

            // Auto advance on correct
            setTimeout(() => {
                fetchNewQuestion()
            }, 1500)
        }
        // If wrong, we wait for user to dismiss modal (handleNextAfterWrong)
    }

    const handleNextAfterWrong = () => {
        // We do NOT clear selected/inputBuffer here.
        // We let fetchNewQuestion change the event.
        // The useEffect [currentEvent] will then reset the state.
        // This ensures 'effectiveSelected' remains valid (pointing to old event) 
        // while the Modal is exiting, preventing visual glitches.
        fetchNewQuestion()
    }

    const handleNumpad = (val) => {
        if (effectiveSelected) return // locked

        if (val === 'DEL') {
            setInputBuffer(prev => prev.slice(0, -1))
            return
        }

        if (val === 'OK') {
            if (inputBuffer.length !== 4) return // Must be 4 digits
            const year = parseInt(inputBuffer)
            handleSelect(year)
            return
        }

        if (inputBuffer.length < 4) {
            setInputBuffer(prev => prev + val)
        }
    }

    // --- RENDER PASS & PLAY TRANSITION ---
    if (phase === 'transition') {
        return (
            <div className="flex flex-col items-center justify-center min-h-[80vh] bg-background text-foreground space-y-8 animate-in fade-in zoom-in duration-300">
                <div className="text-center space-y-4">
                    <h1 className="text-6xl font-black uppercase text-primary">ROUND 1 FINITO</h1>
                    <p className="text-xl font-mono uppercase tracking-widest text-muted-foreground">PASSA IL DISPOSITIVO AL</p>
                    <div className="text-8xl font-black text-foreground animate-bounce">PLAYER 2</div>
                </div>

                <div className="border-4 border-dashed border-muted p-8 rounded-xl bg-card">
                    <p className="text-sm font-mono mb-4 text-center">P1 PUNTEGGIO FINALE: <span className="font-bold text-xl">{p1Score}</span></p>
                    <button
                        onClick={confirmTransition}
                        className="trap-btn text-2xl px-12 py-6 bg-primary text-primary-foreground hover:scale-105 transition-transform"
                    >
                        PRONTO? VIA!
                    </button>
                </div>
            </div>
        )
    }

    // --- RENDER GAME OVER ---
    if (gameOver) {
        const winner = p1Score > p2Score ? 1 : p2Score > p1Score ? 2 : 0
        return (
            <div className="flex flex-col items-center justify-center min-h-[80vh] space-y-8 text-center bg-background text-foreground">
                <motion.div
                    initial={{ scale: 0.8, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="border-4 border-primary p-8 bg-card shadow-[10px_10px_0px_0px_currentColor] max-w-lg w-full"
                >
                    <h1 className="text-6xl font-black uppercase mb-8 tracking-tighter">MISSION COMPLETE</h1>

                    <div className="grid grid-cols-2 gap-8 text-center border-b-2 border-dashed border-muted mb-8 pb-8">
                        <div className={`p-4 ${winner === 1 ? 'bg-primary/10 border-2 border-primary' : ''}`}>
                            <p className="text-xs font-mono uppercase text-muted-foreground">Player 1</p>
                            <p className="text-6xl font-black">{p1Score}</p>
                            {winner === 1 && <span className="text-[10px] font-bold bg-primary text-primary-foreground px-2 py-1 uppercase">VINCITORE</span>}
                        </div>
                        <div className={`p-4 ${winner === 2 ? 'bg-primary/10 border-2 border-primary' : ''}`}>
                            <p className="text-xs font-mono uppercase text-muted-foreground">Player 2</p>
                            <p className="text-6xl font-black">{p2Score}</p>
                            {winner === 2 && <span className="text-[10px] font-bold bg-primary text-primary-foreground px-2 py-1 uppercase">VINCITORE</span>}
                        </div>
                    </div>

                    <div className="text-center mb-8">
                        {winner === 0 ? (
                            <h2 className="text-4xl font-black uppercase text-muted-foreground">PAREGGIO!</h2>
                        ) : (
                            <h2 className="text-4xl font-black uppercase text-primary">PLAYER {winner} VINCE!</h2>
                        )}
                    </div>

                    <div className="flex gap-4 justify-center">
                        <button onClick={() => navigate('/')} className="trap-btn">HOME</button>
                        <button onClick={() => window.location.reload()} className="trap-btn bg-foreground text-background">RIVINCITA</button>
                    </div>
                </motion.div>
            </div>
        )
    }

    if (loading && !currentEvent) {
        return (
            <div className="flex h-[50vh] flex-col items-center justify-center space-y-4">
                <div className="h-8 w-8 animate-spin border-4 border-primary border-t-transparent rounded-full opacity-50"></div>
                <p className="font-mono text-sm animate-pulse tracking-widest">CARICAMENTO DATASTREAM...</p>
            </div>
        )
    }

    if (error) return <div className="text-destructive font-black text-center mt-20 p-4 border border-destructive">ERRORE CRITICO: {error}</div>

    // Calculate progress display logic
    // Usually progress goes 0..limit-1 for P1, then limit..2*limit-1 for P2.
    // So visual progress is (progress % totalQuestions) + 1
    const displayQuestionNum = (progress % totalQuestions) + 1

    return (
        <div className="w-full h-full flex flex-col justify-between py-6 min-h-[80vh] relative">
            {/* Header / Scoreboard */}
            <div className="flex justify-between items-start border-b-4 border-primary pb-4 mb-8">
                {/* P1 Score */}
                <div className={`text-center transition-opacity duration-300 ${currentPlayer === 1 ? 'opacity-100 scale-105' : 'opacity-40 grayscale'}`}>
                    <span className="text-[10px] font-mono uppercase block text-muted-foreground">PLAYER 1</span>
                    <span className="text-3xl font-black">{p1Score}</span>
                    {currentPlayer === 1 && <div className="h-1 w-full bg-primary mt-1 animate-pulse"></div>}
                </div>

                {/* Timer / Progress */}
                <div className="flex flex-col items-center">
                    <div className="text-[10px] font-mono uppercase bg-muted px-3 py-1 mb-2 rounded-full">
                        {currentPlayer === 1 ? "ROUND 1" : "ROUND 2"} • Q {displayQuestionNum}/{totalQuestions}
                    </div>
                    {timeMode === 'timed' ? (
                        <span className={`text-5xl font-black leading-none tabular-nums tracking-tighter ${timeLeft < 3 ? 'text-destructive animate-pulse' : ''}`}>
                            {timeLeft.toFixed(1)}
                        </span>
                    ) : (
                        <span className="text-3xl font-black">∞</span>
                    )}
                </div>

                {/* P2 Score */}
                <div className={`text-center transition-opacity duration-300 ${currentPlayer === 2 ? 'opacity-100 scale-105' : 'opacity-40 grayscale'}`}>
                    <span className="text-[10px] font-mono uppercase block text-muted-foreground">PLAYER 2</span>
                    <span className="text-3xl font-black">{p2Score}</span>
                    {currentPlayer === 2 && <div className="h-1 w-full bg-primary mt-1 animate-pulse"></div>}
                </div>
            </div>

            {/* Question Card */}
            <AnimatePresence mode="wait">
                <motion.div
                    key={currentEvent?.id || 'loading'}
                    initial={{ x: currentPlayer === 1 ? -50 : 50, opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    exit={{ x: currentPlayer === 1 ? 50 : -50, opacity: 0 }}
                    transition={{ type: "spring", stiffness: 300, damping: 25 }}
                    className="flex-grow flex flex-col justify-center items-center text-center mb-8 relative z-0 px-4"
                >
                    <h2 className="text-3xl md:text-5xl font-black uppercase leading-none tracking-tight break-words max-w-4xl">
                        {currentEvent?.description}
                    </h2>
                    <div className="mt-8 flex gap-3 justify-center">
                        <span className="bg-primary text-primary-foreground px-3 py-1 text-[10px] font-bold uppercase tracking-widest">
                            {currentEvent?.main_category}
                        </span>
                        <span className="border-2 border-primary bg-background px-3 py-1 text-[10px] font-bold uppercase tracking-widest">
                            {currentEvent?.sub_category}
                        </span>
                    </div>
                </motion.div>
            </AnimatePresence>

            {/* Options Grid OR Numpad - Keyed to force remount on question change */}
            <div className="w-full max-w-4xl mx-auto" key={currentEvent?.id}>
                {currentEvent?.isSuicide ? (
                    <div className="w-full max-w-sm mx-auto">
                        {/* Display */}
                        <div className={`text-center text-5xl font-black font-mono tracking-[1em] mb-8 p-4 border-b-4 ${effectiveSelected ? (effectiveSelected.isCorrect ? 'text-primary border-primary' : 'text-destructive border-destructive') : 'border-muted'}`}>
                            {inputBuffer.padEnd(4, '_')}
                        </div>

                        {/* Numpad */}
                        <div className="grid grid-cols-3 gap-2">
                            {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => (
                                <button
                                    key={n}
                                    onClick={() => handleNumpad(n.toString())}
                                    className="trap-btn text-2xl h-16 active:bg-primary active:text-primary-foreground"
                                    disabled={effectiveSelected !== null}
                                >
                                    {n}
                                </button>
                            ))}
                            <button onClick={() => handleNumpad('DEL')} className="trap-btn text-xl h-16 text-destructive border-destructive" disabled={effectiveSelected !== null}>DEL</button>
                            <button onClick={() => handleNumpad('0')} className="trap-btn text-2xl h-16 active:bg-primary active:text-primary-foreground" disabled={effectiveSelected !== null}>0</button>
                            <button onClick={() => handleNumpad('OK')} className="trap-btn text-xl h-16 bg-primary text-primary-foreground" disabled={effectiveSelected !== null || inputBuffer.length < 4}>OK</button>
                        </div>
                    </div>
                ) : (
                    <div className="grid grid-cols-2 gap-4 md:gap-6">
                        {options.map((year, idx) => {
                            let statusClass = "trap-btn text-4xl h-32 w-full transition-all duration-200"

                            if (effectiveSelected) {
                                if (effectiveSelected.year === year) {
                                    statusClass += effectiveSelected.isCorrect
                                        ? " bg-primary text-primary-foreground border-primary scale-105 z-10 shadow-[0_0_20px_rgba(var(--primary),0.5)]"
                                        : " bg-destructive text-destructive-foreground border-destructive"
                                } else if (year === currentEvent?.year) {
                                    statusClass += " bg-primary text-primary-foreground opacity-50 scale-95"
                                } else {
                                    statusClass += " opacity-20 scale-90 grayscale"
                                }
                            }

                            return (
                                <motion.button
                                    key={`${currentEvent?.id}-${year}-${idx}`}
                                    initial={{ opacity: 0, y: 20 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: idx * 0.05 }}
                                    whileTap={{ scale: 0.98 }}
                                    onClick={() => handleSelect(year)}
                                    className={statusClass}
                                    disabled={effectiveSelected !== null}
                                >
                                    {year}
                                </motion.button>
                            )
                        })}
                    </div>
                )}
            </div>

            {/* INFO MODAL OVERLAY ON WRONG ANSWER */}
            <AnimatePresence>
                {effectiveSelected && !effectiveSelected.isCorrect && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-50 flex items-center justify-center bg-background/95 p-6 backdrop-blur-sm"
                    >
                        <motion.div
                            initial={{ scale: 0.9, y: 20 }}
                            animate={{ scale: 1, y: 0 }}
                            exit={{ scale: 0.9, y: 20 }}
                            className="w-full max-w-md border-4 border-destructive bg-card p-8 shadow-[12px_12px_0px_0px_currentColor] text-center"
                        >
                            <h2 className="text-7xl font-black text-destructive uppercase mb-4 tracking-tighter loading-none">ERRATO</h2>
                            <div className="text-2xl font-bold mb-2 uppercase tracking-widest">Era il</div>
                            <div className="text-6xl font-black mb-6">{effectiveSelected.correctYear}</div>

                            <div className="bg-destructive/10 p-4 border-l-4 border-destructive text-left mb-8">
                                <p className="font-mono text-xs leading-relaxed uppercase opacity-80">
                                    {effectiveSelected.details || "Dati sensibili non disponibili per questo evento."}
                                </p>
                            </div>

                            <button onClick={handleNextAfterWrong} className="trap-btn w-full bg-destructive text-destructive-foreground hover:bg-destructive/90 text-xl py-4">
                                PROSEGUI MISSIONE &rarr;
                            </button>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    )
}
