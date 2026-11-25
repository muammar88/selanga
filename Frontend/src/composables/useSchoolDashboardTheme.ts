import {
  inject,
  onBeforeUnmount,
  provide,
  shallowRef,
  watchEffect,
  type ComputedRef,
  type InjectionKey,
} from 'vue';

type SchoolDashboardThemeStyle = Record<string, string>;
export type SchoolDashboardThemeSource = Readonly<ComputedRef<SchoolDashboardThemeStyle>>;

const SCHOOL_DASHBOARD_THEME_KEY = Symbol.for(
  'selanga.school-dashboard-theme',
) as InjectionKey<SchoolDashboardThemeSource>;
const activeDashboardTheme = shallowRef<Record<string, string> | null>(null);

export function provideSchoolDashboardTheme(themeStyle: SchoolDashboardThemeSource): void {
  provide(SCHOOL_DASHBOARD_THEME_KEY, themeStyle);
  watchEffect(() => {
    activeDashboardTheme.value = themeStyle.value;
  });
  onBeforeUnmount(() => {
    activeDashboardTheme.value = null;
  });
}

export function useSchoolDashboardTheme(): Readonly<typeof activeDashboardTheme> | null {
  return inject(SCHOOL_DASHBOARD_THEME_KEY, null) ?? activeDashboardTheme;
}
