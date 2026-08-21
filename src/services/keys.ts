/** Every AsyncStorage key the app uses, in one place. */
export const STORAGE_KEYS = {
  history: '@nauta_exam_history',
  settings: '@nauta_settings',
  themeMode: '@nauta_theme_mode',
  localProfile: '@nauta_local_profile',
  reportsQueue: '@nauta_question_reports',
  bookmarks: '@nauta_bookmarks',
  mastery: '@nauta_question_mastery',
  /** Ids of history entries already pushed to the cloud. */
  syncedResults: '@nauta_synced_result_ids',
} as const;
