import { useState, useCallback } from 'react'
import { supabase } from '../lib/supabaseClient'

/**
 * Enhanced Game Logic with Time Config and Details
 */
export const useGameLogic = (difficulty = 'medium', mode = 'infinite', limit = 10, mainCat = null, subCat = null, timeMode = 'timed', customTime = 10) => {
    const [currentEvent, setCurrentEvent] = useState(null)
    const [options, setOptions] = useState([])
    const [loading, setLoading] = useState(true)
    const [score, setScore] = useState(0)
    const [error, setError] = useState(null)
    const [sessionQueue, setSessionQueue] = useState([])
    const [progress, setProgress] = useState(0)
    const [totalQuestions, setTotalQuestions] = useState(limit)
    const [gameOver, setGameOver] = useState(false)

    // Multiplayer State
    const [currentPlayer, setCurrentPlayer] = useState(1) // 1 or 2
    const [p1Score, setP1Score] = useState(0)
    const [p2Score, setP2Score] = useState(0)

    // Initial setup
    const initSession = useCallback(async () => {
        setLoading(true)
        setError(null)
        setSessionQueue([])
        setProgress(0)
        setGameOver(false)
        setScore(0)
        setP1Score(0)
        setP2Score(0)
        setCurrentPlayer(1)

        // Count logic handling for single or multiplayer (if custom)
        // If mode is multi, we need specific handling in UI mostly, Logic handles queue the same.

        try {
            let query = supabase.from('historical_events').select('*')

            // Apply category filters
            if (mainCat) query = query.eq('main_category', mainCat)
            if (subCat && subCat !== "ALL") query = query.eq('sub_category', subCat)

            // Limit strategy
            // If infinite, we fetch one by one.
            // If custom or multi, we fetch queue.
            if (mode === 'custom' || mode === 'multi') {
                const { data, error } = await query.limit(100) // reasonable cap
                if (error) throw error
                if (!data || data.length === 0) throw new Error('No events found.')

                // Shuffle
                const shuffled = [...data]
                for (let i = shuffled.length - 1; i > 0; i--) {
                    const j = Math.floor(Math.random() * (i + 1));
                    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
                }

                // If multiplayer, maybe double the limit or ensure even number?
                // Or just play until limit. User sets Total Questions.
                const queue = shuffled.slice(0, limit)
                setTotalQuestions(queue.length)
                setSessionQueue(queue)
                if (queue.length > 0) processQuestion(queue[0])
            } else {
                // Infinite
                fetchNewQuestion()
            }
        } catch (err) {
            console.error("Init Error:", err)
            setError(err.message)
        } finally {
            setLoading(false)
        }
    }, [mode, limit, mainCat, subCat])

    const processQuestion = (eventData) => {
        const correctYear = eventData.year
        const wrongs = new Set()
        let attempts = 0

        const generateWrongYear = (target) => {
            let diff
            switch (difficulty) {
                case 'easy': diff = Math.floor(Math.random() * 50) + 20; break;
                case 'hard': diff = Math.floor(Math.random() * 5) + 1; break;
                case 'medium': default: diff = Math.floor(Math.random() * 15) + 5; break;
            }
            return Math.random() > 0.5 ? target + diff : target - diff
        }

        while (wrongs.size < 3 && attempts < 100) {
            let w = generateWrongYear(correctYear)
            if (w !== correctYear && !wrongs.has(w)) wrongs.add(w)
            attempts++
        }

        let allOptions = [correctYear, ...Array.from(wrongs)]
        allOptions.sort(() => Math.random() - 0.5);

        setCurrentEvent(eventData)
        setOptions(allOptions)
        setLoading(false)
    }

    const fetchNewQuestion = useCallback(async () => {
        if (mode === 'custom' || mode === 'multi') {
            const nextIndex = progress + 1
            if (nextIndex >= totalQuestions) {
                setGameOver(true)
                return
            }

            // Switch Player if Multi
            if (mode === 'multi') {
                setCurrentPlayer(prev => prev === 1 ? 2 : 1)
            }

            setProgress(nextIndex)
            processQuestion(sessionQueue[nextIndex])
        } else {
            // Infinite
            setLoading(true)
            try {
                const { count } = await supabase.from('historical_events').select('*', { count: 'exact', head: true })
                if (!count) throw new Error('No events')
                const randomOffset = Math.floor(Math.random() * count)
                const { data } = await supabase.from('historical_events').select('*').range(randomOffset, randomOffset).single()
                processQuestion(data)
            } catch (err) {
                setError(err.message)
                setLoading(false)
            }
        }
    }, [mode, progress, sessionQueue, totalQuestions])

    // Update Score Logic
    // In multi, we update p1Score or p2Score based on currentPlayer
    const handleScoreUpdate = (points) => {
        if (mode === 'multi') {
            if (currentPlayer === 1) setP1Score(prev => prev + points)
            else setP2Score(prev => prev + points)
        } else {
            setScore(prev => prev + points)
        }
    }

    return {
        currentEvent,
        options,
        loading,
        score,
        p1Score,
        p2Score,
        currentPlayer,
        handleScoreUpdate,
        fetchNewQuestion,
        initSession,
        error,
        progress,
        totalQuestions,
        gameOver
    }
}
