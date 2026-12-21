interface ImportMetaEnv {
  /** "true" switches the voice assistant section on. Anything else leaves it off. */
  readonly VITE_ENABLE_ASSISTANT?: string
}

/** Set by vite.config.ts: true when frontend/public/resume.pdf exists. */
declare const __HAS_RESUME__: boolean
