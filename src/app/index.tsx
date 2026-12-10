import { Redirect } from 'expo-router';

import { MODE_ROUTES, useMode } from '@/design/mode';

/** Entry route — send the user straight into their current mode's screen. */
export default function Index() {
  const { mode } = useMode();
  return <Redirect href={MODE_ROUTES[mode]} />;
}
