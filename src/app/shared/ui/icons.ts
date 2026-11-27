/**
 * Catalogue d'icônes : on utilise HUGEICONS (pack gratuit `@hugeicons/core-free-icons`).
 *
 * Pourquoi un fichier d'indirection ?
 *  - Les pages parlent en noms métier : <app-icon name="search" />
 *  - Seul CE fichier connaît les noms réels du pack. Changer d'icône = modifier une ligne ici.
 *  - Si un import est inconnu à la compilation, c'est ici (et seulement ici) qu'on le corrige :
 *    cherchez le nom sur https://hugeicons.com/icons (pack gratuit).
 */
import {
  Add01Icon, Airplane01Icon, Alert02Icon, ArrowDown01Icon, ArrowLeft01Icon, ArrowRight01Icon,
  ArrowUpDownIcon, Briefcase01Icon, Building03Icon, Calendar03Icon, Cancel01Icon, CancelCircleIcon,
  CheckmarkBadge01Icon, CheckmarkCircle02Icon, Clock01Icon, Comment01Icon, DashboardSquare01Icon,
  Delete02Icon, Download01Icon, FilterIcon, Flag02Icon, FlashIcon, Folder01Icon, GridViewIcon,
  InformationCircleIcon, Layers01Icon, Link01Icon, ListViewIcon, LockPasswordIcon, Logout01Icon,
  Mail01Icon, Menu01Icon, MoreHorizontalIcon, MoreVerticalIcon, Moon02Icon, Notification01Icon,
  PencilEdit02Icon, Search01Icon, Settings01Icon, SidebarLeftIcon, Sun03Icon, Table01Icon,
  Target01Icon, Tick02Icon, UnfoldMoreIcon, Upload01Icon, UserGroupIcon, UserIcon, ViewIcon, ViewOffIcon,
} from '@hugeicons/core-free-icons';

export const ICONS = {
  dashboard: DashboardSquare01Icon,
  users: UserGroupIcon,
  user: UserIcon,
  settings: Settings01Icon,
  bell: Notification01Icon,
  search: Search01Icon,
  chevronDown: ArrowDown01Icon,
  chevronRight: ArrowRight01Icon,
  chevronLeft: ArrowLeft01Icon,
  chevronsUpDown: UnfoldMoreIcon,
  panelLeft: SidebarLeftIcon,
  mail: Mail01Icon,
  lock: LockPasswordIcon,
  eye: ViewIcon,
  eyeOff: ViewOffIcon,
  check: Tick02Icon,
  checkCircle: CheckmarkCircle02Icon,
  cancelCircle: CancelCircleIcon,
  verified: CheckmarkBadge01Icon,
  alert: Alert02Icon,
  info: InformationCircleIcon,
  vacation: Airplane01Icon,
  clock: Clock01Icon,
  target: Target01Icon,
  flag: Flag02Icon,
  link: Link01Icon,
  calendar: Calendar03Icon,
  message: Comment01Icon,
  filter: FilterIcon,
  sort: ArrowUpDownIcon,
  zap: FlashIcon,
  more: MoreHorizontalIcon,
  moreVertical: MoreVerticalIcon,
  plus: Add01Icon,
  kanban: GridViewIcon,
  list: ListViewIcon,
  table: Table01Icon,
  layers: Layers01Icon,
  folder: Folder01Icon,
  briefcase: Briefcase01Icon,
  building: Building03Icon,
  sun: Sun03Icon,
  moon: Moon02Icon,
  menu: Menu01Icon,
  x: Cancel01Icon,
  logout: Logout01Icon,
  download: Download01Icon,
  upload: Upload01Icon,
  trash: Delete02Icon,
  edit: PencilEdit02Icon,
} as const;

/**
 * Icônes dessinées en SVG (tracés 24×24, trait arrondi) pour les besoins que le pack gratuit
 * ne couvre pas avec certitude. Chaque entrée = liste de tracés `d`.
 */
export const CUSTOM_ICONS = {
  maximize: ['M15 3h6v6', 'm21 3-7 7', 'm3 21 7-7', 'M9 21H3v-6'],
  star: ['M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z'],
  tag: [
    'M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z',
    'M7.5 7.5h.01',
  ],
  flame: [
    'M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z',
  ],
  paperclip: ['m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48'],
  file: ['M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z', 'M14 2v6h6'],
  arrowUpRight: ['M7 17 17 7', 'M7 7h10v10'],
  spinner: [
    'M10.1 2.182a10 10 0 0 1 3.8 0', 'M13.9 21.818a10 10 0 0 1-3.8 0', 'M17.609 3.721a10 10 0 0 1 2.69 2.7',
    'M2.182 13.9a10 10 0 0 1 0-3.8', 'M20.279 17.609a10 10 0 0 1-2.7 2.69', 'M21.818 10.1a10 10 0 0 1 0 3.8',
    'M3.721 6.391a10 10 0 0 1 2.7-2.7', 'M6.391 20.279a10 10 0 0 1-2.69-2.7',
  ],
  columns: ['M3 5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z', 'M9 3v18', 'M15 3v18'],
  timeline: ['M8 6h10', 'M6 12h9', 'M11 18h7'],
  send: ['m22 2-7 20-4-9-9-4z', 'M22 2 11 13'],
  userPlus: ['M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2', 'M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0z', 'M19 8v6', 'M22 11h-6'],
  activity: ['M22 12h-4l-3 9L9 3l-3 9H2'],
} as const;

/** Union des noms disponibles (autocomplétion partout). */
export type IconName = keyof typeof ICONS | keyof typeof CUSTOM_ICONS;
