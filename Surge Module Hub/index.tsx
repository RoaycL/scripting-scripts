import { Navigation, Script } from 'scripting'
import Dashboard from './dashboard'

async function main() {
  try {
    await Navigation.present({ element: <Dashboard />, modalPresentationStyle: 'fullScreen', swipeBackBehavior: 'dismiss' })
  } finally {
    Script.exit()
  }
}

main()
