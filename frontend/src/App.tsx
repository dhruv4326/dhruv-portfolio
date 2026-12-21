import { Suspense, lazy } from 'react'
import Hero from './components/Hero'
import Nav from './components/Nav'
import { About, AgentIQ, Contact, Education, Footer, Projects, Skills } from './components/Sections'

// The voice assistant is switched on with VITE_ENABLE_ASSISTANT=true (default: off).
// When off, the module is never imported, so livekit-client is not downloaded and no /api call is made.
const ASSISTANT_ON = import.meta.env.VITE_ENABLE_ASSISTANT === 'true'
const AssistantSection = ASSISTANT_ON ? lazy(() => import('./components/AssistantSection')) : null

export default function App() {
  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      <Nav />
      <main id="main">
        <div id="top" />
        <Hero />
        <About />
        {AssistantSection && (
          <Suspense fallback={null}>
            <AssistantSection />
          </Suspense>
        )}
        <AgentIQ />
        <Projects />
        <Skills />
        <Education />
        <Contact />
      </main>
      <Footer />
    </>
  )
}
