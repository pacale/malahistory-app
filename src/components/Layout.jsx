import { Outlet } from 'react-router-dom'

export default function Layout() {
    return (
        <div className="min-h-screen w-full flex flex-col items-center justify-center p-4 selection:bg-primary selection:text-primary-foreground">
            <main className="w-full max-w-md relative">
                <Outlet />
            </main>
        </div>
    )
}
