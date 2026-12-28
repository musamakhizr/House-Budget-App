import ChartColumn from 'lucide-react-native/icons/chart-column';
import House from 'lucide-react-native/icons/house';
import Scale from 'lucide-react-native/icons/scale';

import { AppTabs } from '../../kit/components/AppTabs';
import { CalendarDays, Settings } from '../../kit/icons';

export default function TabsLayout() {
  return (
    <AppTabs
      tabs={[
        { name: 'index', href: '/', label: 'Month', icon: CalendarDays },
        { name: 'settle', href: '/settle', label: 'Settle', icon: Scale },
        { name: 'charts', href: '/charts', label: 'Charts', icon: ChartColumn },
        { name: 'house', href: '/house', label: 'House', icon: House },
        { name: 'settings', href: '/settings', label: 'Settings', icon: Settings },
      ]}
    />
  );
}
