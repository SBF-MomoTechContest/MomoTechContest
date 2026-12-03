import {
  UserOverview, UserGoal, UserHistory, UserReport, UserTry, ScenarioResult, UserSettings,
  AdminOverview, AdminAsk, AdminConfirm, AdminResult, AdminSaved,
} from './LivePages.jsx'
import { createElement } from 'react'
import UserOnboarding from './UserOnboarding.jsx'

const Intro = () => createElement(UserOnboarding, { step: 0 })
const Data = () => createElement(UserOnboarding, { step: 1 })
const Goal = () => createElement(UserOnboarding, { step: 2 })
const Ready = () => createElement(UserOnboarding, { step: 3 })

export const LIVE_COMPONENTS = {
  'user:f0a': Intro, 'user:f0b': Data, 'user:f0p': Goal, 'user:f0c': Ready,
  'user:f1': UserOverview, 'user:f2': UserGoal, 'user:f3': UserHistory,
  'user:f4': UserReport, 'user:f5a': UserTry, 'user:f5b': ScenarioResult, 'user:f6': UserSettings,
  'admin:a1': AdminOverview, 'admin:a2a': AdminAsk, 'admin:a2b': AdminConfirm,
  'admin:a3': AdminResult, 'admin:a4': AdminSaved, 'admin:a5': AdminSaved,
}
