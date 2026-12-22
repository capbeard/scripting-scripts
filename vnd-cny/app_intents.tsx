import { AppIntentManager, AppIntentProtocol, Widget } from 'scripting'

export const RefreshIntent = AppIntentManager.register({
  name: 'VndCnyRefreshIntent',
  protocol: AppIntentProtocol.AppIntent,
  perform: async (_: undefined) => {
    Widget.reloadAll()
  },
})
