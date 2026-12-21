import AssistantLauncher from './components/AssistantLauncher'
import Hero from './components/Hero'
import Nav from './components/Nav'
import { About, AgentIQ, Contact, Education, Footer, Projects, Skills } from './components/Sections'

// The voice assistant is on unless VITE_ENABLE_ASSISTANT=false.
// It is a corner button that opens a panel; when off, the panel is never loaded and no /api call is made.
const ASSISTANT_ON = import.meta.env.VITE_ENABLE_ASSISTANT !== 'false'

export default function App() {
  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      <Nav />
      <main id="main">
        <div id="top" />
        <Hero assistant={ASSISTANT_ON} />
        <About />
        <AgentIQ />
        <Projects />
        <Skills />
        <Education />
        <Contact />
      </main>
      <Footer />
      {ASSISTANT_ON && <AssistantLauncher />}
    </>
  )
}
