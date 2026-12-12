import { render } from 'preact'
import { App } from './app'
import '@fontsource-variable/bricolage-grotesque/standard.css'
import '@fontsource/dm-mono/400.css'
import '@fontsource/dm-mono/500.css'
import './styles/tokens.css'
import './styles/base.css'
import './styles/components.css'

const root = document.getElementById('app')
if (root) render(<App />, root)
