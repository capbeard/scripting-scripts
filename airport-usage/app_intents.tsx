import { AppIntentManager, AppIntentProtocol, Widget } from 'scripting'

export const RefreshIntent = AppIntentManager.register({
  name: 'AirportUsageRefreshIntent',
  protocol: AppIntentProtocol.AppIntent,
  perform: async (_: undefined) => {
    Widget.reloadAll()
  },
})
