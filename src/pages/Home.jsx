import { motion } from 'framer-motion'
import { Link, useNavigate } from 'react-router-dom'

export default function Home() {
    const navigate = useNavigate()

    return (
        <div className="min-h-[80vh] flex flex-col justify-center items-center py-10 relative overflow-hidden">
            {/* Background Decorative Elements */}
            <div className="absolute top-0 left-0 w-full h-full opacity-10 pointer-events-none z-0">
                <div className="absolute top-10 left-10 w-32 h-32 border-4 border-current rounded-full"></div>
                <div className="absolute bottom-10 right-10 w-48 h-48 border-2 border-current rotate-12"></div>
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-[20rem] font-black opacity-5 blur-sm select-none">TRAP</div>
            </div>

            <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: "spring", stiffness: 260, damping: 20 }}
                className="z-10 text-center space-y-2 mb-12"
            >
                <h1 className="text-8xl md:text-9xl font-black leading-[0.8] tracking-tighter uppercase relative">
                    MINIMAL<br />
                    <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-destructive via-primary animate-pulse">TRAP</span><br />
                    HISTORY
                </h1>
                <div className="inline-block bg-primary text-primary-foreground px-4 py-1 text-sm font-mono font-bold uppercase tracking-[0.5em] rotate-2">
                    Edizione Geopolitica
                </div>
            </motion.div>

            <motion.div
                initial={{ y: 50, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.2 }}
                className="grid gap-4 w-full max-w-xs z-10"
            >


                <button
                    onClick={() => navigate('/setup')}
                    className="trap-btn text-xl py-6 tracking-widest"
                >
                    INIZIA MISSIONE
                </button>
            </motion.div>

            <footer className="fixed bottom-4 left-0 w-full text-center text-[10px] uppercase text-muted-foreground font-mono">
                Stato Sistema: <span className="text-green-500 animate-pulse">● ONLINE</span>
            </footer>
        </div>
    )
}
