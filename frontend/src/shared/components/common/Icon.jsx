import {
  ArrowRight, BadgeCheck, Calendar, CalendarDays, CircleCheck, CircleDot, Clock,
  Dumbbell, Handshake, Heart, HeartHandshake, History as HistoryIcon, Images,
  Landmark, LogOut, Mail, Map as MapIcon, MapPin, Menu, MessageCircle, MoveRight,
  Phone, User, UserCheck, Users, X,
} from 'lucide-react'
import { cn } from '@/shared/lib/utils'

const ICONS = {
  sports_soccer: CircleDot, schedule: Clock, stadium: Landmark, handshake: Handshake,
  groups: Users, history: HistoryIcon, verified: BadgeCheck, fitness_center: Dumbbell,
  volunteer_activism: HeartHandshake, check_circle: CircleCheck, arrow_forward: ArrowRight,
  calendar_month: CalendarDays, calendar_today: Calendar, map: MapIcon, photo_library: Images,
  how_to_reg: UserCheck, location_on: MapPin, favorite: Heart, trending_flat: MoveRight,
  call: Phone, mail: Mail, chat: MessageCircle, menu: Menu, close: X, logout: LogOut, person: User,
}

function Icon({ name, className }) {
  const Component = ICONS[name]
  if (!Component) return null
  return <Component aria-hidden="true" width="1em" height="1em" className={cn('shrink-0', className)} />
}

export default Icon