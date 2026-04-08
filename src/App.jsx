import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { Analytics } from '@vercel/analytics/react'
import Layout from './components/Layout'
import Home from './pages/Home'
import Quiz from './pages/Quiz'
import Timeline from './pages/Timeline'
import PassPlay from './pages/PassPlay'
import SetupQuiz from './pages/SetupQuiz'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Home />} />
          <Route path="/quiz" element={<Quiz />} />
          <Route path="/timeline" element={<Timeline />} />
          <Route path="/pass-play" element={<PassPlay />} />
          <Route path="/setup" element={<SetupQuiz />} />
        </Route>
      </Routes>
      <Analytics />
    </BrowserRouter>
  )
}
