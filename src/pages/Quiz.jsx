import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useLocation, useNavigate } from 'react-router-dom'
import { useGameLogic } from '../hooks/useGameLogic'
import confetti from 'canvas-confetti'

export default function Quiz() {
    const location = useLocation()
    const navigate = useNavigate()

    // Parse constraints
    const { mode, config } = location.state || { mode: 'infinite', config: {} }

    const difficulty = config?.difficulty || 'medium'

    const {
        currentEvent, options, loading, score, p1Score, p2Score, currentPlayer,
        handleScoreUpdate, fetchNewQuestion, initSession, error,
        progress, totalQuestions, gameOver
    } = useGameLogic(difficulty, mode, config?.limit, config?.mainCat, config?.subCat)

    // Config Defaults
    const timeMode = config?.timeMode || 'timed'
    const customTime = config?.customTime || 10

    const [timeLeft, setTimeLeft] = useState(customTime)
    const [selected, setSelected] = useState(null)
    const [correctCount, setCorrectCount] = useState(0)
    const [inputBuffer, setInputBuffer] = useState("") // For Suicide Mode
    const [wrongAnswerInfo, setWrongAnswerInfo] = useState(null) // Store question info when wrong
    const [menuOpen, setMenuOpen] = useState(false) // In-game menu
    const [paused, setPaused] = useState(false) // Pause state

    // Initial Setup
    useEffect(() => {
        initSession()
    }, [initSession])

    // Timer Logic
    useEffect(() => {
        if (loading || selected !== null || gameOver || !currentEvent || timeMode === 'infinite' || paused) return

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
    }, [loading, selected, gameOver, currentEvent, timeMode, paused])

    // Timeout Check
    useEffect(() => {
        if (timeMode === 'timed' && timeLeft === 0 && selected === null && !gameOver && currentEvent) {
            handleTimeout()
        }
    }, [timeLeft, selected, gameOver, currentEvent])

    // Reset local state for next question
    useEffect(() => {
        if (currentEvent) {
            setTimeLeft(config?.customTime || 10)
            setSelected(null)
            setInputBuffer("")
            setWrongAnswerInfo(null)
        }
    }, [currentEvent])

    const handleTimeout = () => {
        setSelected({ timeout: true, isCorrect: false })
        setWrongAnswerInfo({
            year: currentEvent.year,
            details: currentEvent.details
        })
        // Show info modal (timeout is same as wrong)
    }

    const handleSelect = (year) => {
        if (selected !== null) return // debounce

        const isCorrect = year === currentEvent.year
        setSelected({ year, isCorrect })

        // Save current question info for modal display (prevents flash during animation)
        if (!isCorrect) {
            setWrongAnswerInfo({
                year: currentEvent.year,
                details: currentEvent.details
            })
        }

        if (isCorrect) {
            const timeBonus = timeMode === 'timed' ? Math.floor(timeLeft) : 0
            handleScoreUpdate(10 + timeBonus)
            if (mode !== 'multi') setCorrectCount(prev => prev + 1)

            confetti({
                particleCount: 50,
                spread: 60,
                origin: { y: 0.6 },
                colors: ['#000000', '#ffffff'],
                disableForReducedMotion: true
            })

            // Auto advance on correct
            setTimeout(() => {
                fetchNewQuestion()
            }, 1500)
        }
        // If wrong, we wait for user to dismiss modal
    }

    const handleNextAfterWrong = () => {
        fetchNewQuestion()
    }

    const handleNumpad = (val) => {
        if (selected) return // locked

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

    // GAME OVER SCREEN
    if (gameOver) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[80vh] space-y-8 text-center bg-background text-foreground">
                <motion.div
                    initial={{ scale: 0.8, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="border-4 border-primary p-8 bg-card shadow-[10px_10px_0px_0px_currentColor] max-w-sm"
                >
                    <h1 className="text-6xl font-black uppercase mb-4 tracking-tighter">Mission Complete</h1>

                    {mode === 'multi' ? (
                        <div className="grid grid-cols-2 gap-8 text-center border-t-2 border-dashed pt-4">
                            <div>
                                <p className="text-xs font-mono uppercase text-muted-foreground">Player 1</p>
                                <p className="text-5xl font-black">{p1Score}</p>
                            </div>
                            <div>
                                <p className="text-xs font-mono uppercase text-muted-foreground">Player 2</p>
                                <p className="text-5xl font-black">{p2Score}</p>
                            </div>
                        </div>
                    ) : (
                        <div className="grid grid-cols-2 gap-8 text-left border-t-2 border-dashed pt-4">
                            <div>
                                <p className="text-xs font-mono uppercase text-muted-foreground">Final Score</p>
                                <p className="text-5xl font-black">{score}</p>
                            </div>
                            <div>
                                <p className="text-xs font-mono uppercase text-muted-foreground">Accuracy</p>
                                <p className="text-5xl font-black">{correctCount}/{totalQuestions}</p>
                            </div>
                        </div>
                    )}
                </motion.div>

                <div className="flex gap-4">
                    <button onClick={() => navigate('/')} className="trap-btn">Home</button>
                    <button onClick={() => navigate('/setup')} className="trap-btn bg-foreground text-background">Replay</button>
                </div>
            </div>
        )
    }

    if (loading && !currentEvent) {
        return (
            <div className="flex h-[50vh] flex-col items-center justify-center space-y-4">
                <div className="h-8 w-8 animate-spin border-4 border-primary border-t-transparent rounded-full opacity-50"></div>
                <p className="font-mono text-sm animate-pulse tracking-widest">INITIALIZING...</p>
            </div>
        )
    }

    if (error) return <div className="text-destructive font-black text-center mt-20 p-4 border border-destructive">SYSTEM ERROR: {error}</div>

    return (
        <div className="w-full h-full flex flex-col justify-between py-6 min-h-[80vh] relative">
            {/* Header */}
            <div className="flex justify-between items-end border-b-4 border-primary pb-4 mb-8">
                <div>
                    {mode === 'multi' ? (
                        <div className="flex gap-4">
                            <div className={`text-center ${currentPlayer === 1 ? 'opacity-100 scale-110' : 'opacity-40'}`}>
                                <span className="text-[10px] font-mono uppercase block">P1</span>
                                <span className="text-2xl font-black">{p1Score}</span>
                            </div>
                            <div className={`text-center ${currentPlayer === 2 ? 'opacity-100 scale-110' : 'opacity-40'}`}>
                                <span className="text-[10px] font-mono uppercase block">P2</span>
                                <span className="text-2xl font-black">{p2Score}</span>
                            </div>
                        </div>
                    ) : (
                        <div>
                            <span className="text-[10px] font-mono uppercase text-muted-foreground block tracking-wider">Score</span>
                            <span className="text-4xl font-black leading-none tabular-nums tracking-tighter">{score.toString().padStart(4, '0')}</span>
                        </div>
                    )}
                </div>

                {/* Progress / Timer */}
                <div className="text-center">
                    <span className="text-[10px] font-mono uppercase text-muted-foreground block tracking-wider">
                        {mode === 'infinite' ? 'Infinite Run' : `Q ${progress + 1} / ${totalQuestions}`}
                    </span>
                    {timeMode === 'timed' ? (
                        <span className={`text-4xl font-black leading-none tabular-nums tracking-tighter ${timeLeft < 3 ? 'text-destructive animate-pulse' : ''} ${paused ? 'opacity-50' : ''}`}>
                            {paused ? '⏸' : `${timeLeft.toFixed(1)}s`}
                        </span>
                    ) : (
                        <span className="text-2xl font-black">∞</span>
                    )}
                </div>

                {/* Menu Button */}
                {mode !== 'multi' && (
                    <div className="relative">
                        <button 
                            onClick={() => { setMenuOpen(!menuOpen); if (!menuOpen) setPaused(true); }}
                            className="trap-btn px-3 py-2 text-xl"
                        >
                            ☰
                        </button>
                    </div>
                )}
            </div>

            {/* In-Game Menu Overlay */}
            <AnimatePresence>
                {menuOpen && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-50 flex items-center justify-center bg-background/95 p-6"
                    >
                        <motion.div
                            initial={{ scale: 0.9, y: 20 }}
                            animate={{ scale: 1, y: 0 }}
                            exit={{ scale: 0.9, y: 20 }}
                            className="w-full max-w-sm border-4 border-primary bg-card p-6 shadow-[8px_8px_0px_0px_currentColor] text-center space-y-4"
                        >
                            <h2 className="text-4xl font-black uppercase mb-6">PAUSA</h2>
                            
                            <button 
                                onClick={() => { setMenuOpen(false); setPaused(false); }}
                                className="trap-btn w-full bg-primary text-primary-foreground text-xl py-4"
                            >
                                ▶ RIPRENDI
                            </button>
                            
                            <button 
                                onClick={() => navigate('/setup')}
                                className="trap-btn w-full text-lg py-3"
                            >
                                🔄 NUOVO QUIZ
                            </button>
                            
                            <button 
                                onClick={() => navigate('/')}
                                className="trap-btn w-full text-lg py-3"
                            >
                                🏠 HOME
                            </button>
                            
                            <div className="border-t-2 border-dashed border-muted pt-4 mt-4">
                                <p className="text-xs font-mono text-muted-foreground mb-2">PUNTEGGIO ATTUALE: {score}</p>
                                <p className="text-xs font-mono text-muted-foreground">RISPOSTE CORRETTE: {correctCount}/{progress}</p>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Question Card */}
            <AnimatePresence mode="wait">
                <motion.div
                    key={currentEvent?.id || 'loading'}
                    initial={{ x: 50, opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    exit={{ x: -50, opacity: 0 }}
                    transition={{ type: "spring", stiffness: 300, damping: 25 }}
                    className="flex-grow flex flex-col justify-center items-center text-center mb-8 relative z-0"
                >
                    <h2 className="text-2xl md:text-4xl font-black uppercase leading-none tracking-tight">
                        {currentEvent?.description}
                    </h2>
                    <div className="mt-6 flex gap-2 justify-center">
                        <span className="bg-primary text-primary-foreground px-3 py-1 text-[10px] font-bold uppercase tracking-widest">
                            {currentEvent?.main_category}
                        </span>
                        <span className="border-2 border-primary bg-background px-3 py-1 text-[10px] font-bold uppercase tracking-widest">
                            {currentEvent?.sub_category}
                        </span>
                        {mode === 'multi' && (
                            <span className="bg-destructive text-destructive-foreground px-3 py-1 text-[10px] font-bold uppercase tracking-widest animate-pulse">
                                P{currentPlayer} TURN
                            </span>
                        )}
                    </div>
                </motion.div>
            </AnimatePresence>

            {/* Options Grid OR Numpad */}
            {currentEvent?.isSuicide ? (
                <div className="w-full max-w-sm mx-auto">
                    {/* Display */}
                    <div className={`text-center text-5xl font-black font-mono tracking-[1em] mb-8 p-4 border-b-4 ${selected ? (selected.isCorrect ? 'text-primary border-primary' : 'text-destructive border-destructive') : 'border-muted'}`}>
                        {inputBuffer.padEnd(4, '_')}
                    </div>

                    {/* Numpad */}
                    <div className="grid grid-cols-3 gap-2">
                        {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => (
                            <button
                                key={n}
                                onClick={() => handleNumpad(n.toString())}
                                className="trap-btn text-2xl h-16 active:bg-primary active:text-primary-foreground"
                                disabled={selected !== null}
                            >
                                {n}
                            </button>
                        ))}
                        <button onClick={() => handleNumpad('DEL')} className="trap-btn text-xl h-16 text-destructive border-destructive" disabled={selected !== null}>DEL</button>
                        <button onClick={() => handleNumpad('0')} className="trap-btn text-2xl h-16 active:bg-primary active:text-primary-foreground" disabled={selected !== null}>0</button>
                        <button onClick={() => handleNumpad('OK')} className="trap-btn text-xl h-16 bg-primary text-primary-foreground" disabled={selected !== null || inputBuffer.length < 4}>OK</button>
                    </div>
                </div>
            ) : (
                <div className="grid grid-cols-2 gap-4">
                    {options.map((year, idx) => {
                        let statusClass = "trap-btn text-3xl h-32 w-full transition-all duration-200"
                        if (selected) {
                            if (selected.year === year) {
                                statusClass += selected.isCorrect
                                    ? " bg-primary text-primary-foreground border-primary scale-105 z-10"
                                    : " bg-destructive text-destructive-foreground border-destructive"
                            } else if (year === currentEvent?.year) {
                                statusClass += " bg-primary text-primary-foreground opacity-50 scale-95"
                            } else {
                                statusClass += " opacity-20 scale-90 grayscale"
                            }
                        }

                        return (
                            <motion.button
                                key={`${currentEvent?.id}-${year}-${idx}`} // Force clean render per question
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: idx * 0.05 }}
                                whileTap={{ scale: 0.98 }}
                                onClick={() => handleSelect(year)}
                                className={statusClass}
                                disabled={selected !== null}
                            >
                                {year}
                            </motion.button>
                        )
                    })}
                </div>
            )}

            {/* INFO MODAL OVERLAY ON WRONG ANSWER */}
            <AnimatePresence>
                {selected && !selected.isCorrect && (
                    <motion.div
                        initial={{ opacity: 0, backdropFilter: "blur(0px)" }}
                        animate={{ opacity: 1, backdropFilter: "blur(0px)" }}
                        exit={{ opacity: 0, backdropFilter: "blur(0px)" }}
                        className="fixed inset-0 z-50 flex items-center justify-center bg-background/90 p-6"
                    >
                        <motion.div
                            initial={{ scale: 0.9, y: 20 }}
                            animate={{ scale: 1, y: 0 }}
                            exit={{ scale: 0.9, y: 20 }}
                            className="w-full max-w-sm border-4 border-destructive bg-card p-6 shadow-[8px_8px_0px_0px_currentColor] text-center"
                        >
                            <h2 className="text-6xl font-black text-destructive uppercase mb-2">WRONG</h2>
                            <div className="text-4xl font-black mb-4">{wrongAnswerInfo?.year || currentEvent.year}</div>
                            <p className="font-mono text-sm leading-relaxed mb-8 uppercase">
                                {wrongAnswerInfo?.details || currentEvent.details || "DATA CORRUPTED // NO DETAILS AVAILABLE"}
                            </p>

                            <button onClick={handleNextAfterWrong} className="trap-btn w-full bg-destructive text-destructive-foreground hover:bg-destructive/90">
                                CONTINUE
                            </button>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    )
}
