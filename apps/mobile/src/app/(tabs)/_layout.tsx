/**
 * The signed-in app: three tabs, Learn / Shop / Me (addendum F.9).
 * Shop and Me only show when the `shop_enabled` switch is on. With just Learn
 * left, the tab bar is hidden and Learn shows a settings button instead.
 */
import { Tabs } from 'expo-router';
import { BookOpenTextIcon, StorefrontIcon, UserCircleIcon, type Icon } from 'phosphor-react-native';

import { useAppConfig } from '@/api/config';
import { AppText } from '@/components/AppText';
import { useTheme } from '@/design/theme';
import { iconSize, minTapTarget, space, type Palette } from '@/design/tokens';

// The active tab gets a filled icon AND a bold label, so it never relies on colour alone.
function tabIcon(IconComponent: Icon, colors: Palette) {
  function TabIcon({ focused }: { focused: boolean }) {
    return (
      <IconComponent
        size={iconSize.md}
        color={focused ? colors.text : colors.textMuted}
        weight={focused ? 'fill' : 'bold'}
      />
    );
  }
  return TabIcon;
}

function tabLabel(text: string) {
  function TabLabel({ focused }: { focused: boolean }) {
    return (
      <AppText
        variant="caption"
        weight={focused ? 'headline' : 'body'}
        color={focused ? 'text' : 'textMuted'}
      >
        {text}
      </AppText>
    );
  }
  return TabLabel;
}

export default function TabsLayout() {
  const { colors } = useTheme();
  const { shopEnabled } = useAppConfig();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: colors.base },
        tabBarActiveTintColor: colors.text,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: shopEnabled
          ? {
              backgroundColor: colors.surface,
              borderTopColor: colors.border,
              paddingTop: space.sm,
            }
          : { display: 'none' },
        tabBarItemStyle: { minHeight: minTapTarget },
      }}
    >
      <Tabs.Screen
        name="learn"
        options={{
          title: 'Learn',
          tabBarIcon: tabIcon(BookOpenTextIcon, colors),
          tabBarLabel: tabLabel('Learn'),
        }}
      />
      <Tabs.Screen
        name="shop"
        options={{
          title: 'Shop',
          tabBarIcon: tabIcon(StorefrontIcon, colors),
          tabBarLabel: tabLabel('Shop'),
          href: shopEnabled ? undefined : null,
        }}
      />
      <Tabs.Screen
        name="me"
        options={{
          title: 'Me',
          tabBarIcon: tabIcon(UserCircleIcon, colors),
          tabBarLabel: tabLabel('Me'),
          href: shopEnabled ? undefined : null,
        }}
      />
    </Tabs>
  );
}
