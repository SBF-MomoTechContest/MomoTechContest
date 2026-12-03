import {
  UserOverview, UserGoal, UserHistory, UserReport, UserTry, ScenarioResult, UserSettings,
  AdminOverview, AdminAsk, AdminConfirm, AdminResult, AdminSaved,
} from './LivePages.jsx'

export const LIVE_COMPONENTS = {
  'user:f1': UserOverview, 'user:f2': UserGoal, 'user:f3': UserHistory,
  'user:f4': UserReport, 'user:f5a': UserTry, 'user:f5b': ScenarioResult, 'user:f6': UserSettings,
  'admin:a1': AdminOverview, 'admin:a2a': AdminAsk, 'admin:a2b': AdminConfirm,
  'admin:a3': AdminResult, 'admin:a4': AdminSaved, 'admin:a5': AdminSaved,
}
