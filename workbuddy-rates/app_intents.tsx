import { AppIntentManager, AppIntentProtocol, Widget } from 'scripting'

export const RefreshIntent = AppIntentManager.register({
  name: 'WorkBuddyRatesRefreshIntent',
  protocol: AppIntentProtocol.AppIntent,
  perform: async (_: undefined) => {
    Widget.reloadAll()
  },
})
