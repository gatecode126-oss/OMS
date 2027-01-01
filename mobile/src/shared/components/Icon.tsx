/**
 * @file Icon.tsx
 * @description Lucide icons behind the Ionicons names that callers already pass. "-outline" is optional.
 */

import React from 'react';
import { StyleProp, ViewStyle } from 'react-native';
import {
  AlarmClock, Archive, ArrowDown, ArrowDownCircle, ArrowLeft, ArrowRight, ArrowUp, AtSign, Ban, BarChart3, Bell, BellOff,
  Briefcase, Building2, Calendar, CalendarCheck, CalendarX, Camera, Car, Check, CheckCheck, ChevronDown, ChevronLeft,
  ChevronRight, ChevronUp, Circle, CircleAlert, CircleCheck, CircleHelp, CirclePlus, CircleUser, CircleX, Clipboard, Clock,
  CloudDownload, CloudUpload, Copy, CreditCard, Crop, Download, Ellipsis, EllipsisVertical, ExternalLink, Eye, EyeOff, File,
  FileText, Filter, Fingerprint, Flag, Folder, FolderOpen, Forward, Funnel, Gift, GitBranch, GitPullRequest, Globe,
  Grid3x3, House, Hourglass, IdCard, Image, Images, Info, Key, Keyboard, LayoutGrid, Link, List, Lock, LogIn, LogOut, Mail,
  MailOpen, Map, MapPin, Maximize, Megaphone, MessageCircle, MessagesSquare, Mic, Paperclip, Pause, Pencil, Phone, Pin, Play,
  Plus, Power, QrCode, Receipt, RefreshCw, Reply, Search, Send, Server, Settings, Share2, Shield, ShieldCheck, Signal,
  SlidersHorizontal, Smartphone, Smile, Sparkles, SquareCheck, SquarePen, Gauge, Star, Stethoscope, SwitchCamera, Ticket,
  Trash2, TrendingUp, TriangleAlert, Undo2, User, UserPlus, Users, Utensils, Video, Volume2, VolumeX, Wallet, Banknote,
  Wifi, X, Activity, LucideIcon,
} from 'lucide-react-native';

const map: Record<string, LucideIcon> = {
  add: Plus, 'add-circle': CirclePlus, alarm: AlarmClock, 'alert-circle': CircleAlert, apps: LayoutGrid, archive: Archive,
  'arrow-back': ArrowLeft, 'arrow-down': ArrowDown, 'arrow-down-circle': ArrowDownCircle, 'arrow-forward': ArrowRight,
  'arrow-redo': Forward, 'arrow-undo': Undo2, 'arrow-up': ArrowUp, at: AtSign, ban: Ban, 'bar-chart': BarChart3,
  briefcase: Briefcase, business: Building2, calendar: Calendar, 'calendar-clear': CalendarX, today: CalendarCheck,
  call: Phone, camera: Camera, 'camera-reverse': SwitchCamera, car: Car, card: CreditCard, cash: Banknote, cellular: Signal,
  'chatbubble-ellipses': MessageCircle, chatbubble: MessageCircle, chatbubbles: MessagesSquare, checkbox: SquareCheck,
  checkmark: Check, 'checkmark-circle': CircleCheck, 'checkmark-done': CheckCheck, 'chevron-back': ChevronLeft,
  'chevron-down': ChevronDown, 'chevron-forward': ChevronRight, 'chevron-up': ChevronUp, clipboard: Clipboard, close: X,
  'close-circle': CircleX, 'cloud-download': CloudDownload, 'cloud-upload': CloudUpload, copy: Copy, create: SquarePen,
  crop: Crop, document: File, 'document-attach': Paperclip, 'document-text': FileText, download: Download, ellipse: Circle,
  'ellipsis-horizontal': Ellipsis, 'ellipsis-vertical': EllipsisVertical, enter: LogIn, exit: LogOut, eye: Eye,
  'eye-off': EyeOff, filter: Filter, 'finger-print': Fingerprint, flag: Flag, folder: Folder, 'folder-open': FolderOpen,
  funnel: Funnel, gift: Gift, 'git-branch': GitBranch, 'git-pull-request': GitPullRequest, globe: Globe, grid: Grid3x3,
  happy: Smile, 'help-circle': CircleHelp, home: House, hourglass: Hourglass, 'id-card': IdCard, image: Image,
  images: Images, 'information-circle': Info, key: Key, keypad: Keyboard, link: Link, list: List, location: MapPin,
  'lock-closed': Lock, 'log-out': LogOut, mail: Mail, 'mail-open': MailOpen, map: Map, medical: Stethoscope,
  megaphone: Megaphone, mic: Mic, 'mic-circle': Mic, notifications: Bell, 'notifications-off': BellOff, open: ExternalLink,
  options: SlidersHorizontal, pause: Pause, pencil: Pencil, people: Users, person: User, 'person-add': UserPlus,
  'person-circle': CircleUser, 'phone-portrait': Smartphone, pin: Pin, play: Play, 'play-circle': Play, power: Power,
  pulse: Activity, 'qr-code': QrCode, receipt: Receipt, refresh: RefreshCw, 'refresh-circle': RefreshCw, reload: RefreshCw,
  restaurant: Utensils, search: Search, send: Send, server: Server, settings: Settings, share: Share2,
  'share-social': Share2, 'shield-checkmark': ShieldCheck, shield: Shield, sparkles: Sparkles, speedometer: Gauge,
  star: Star, 'stats-chart': BarChart3, sync: RefreshCw, ticket: Ticket, time: Clock, trash: Trash2, 'trash-bin': Trash2,
  'trending-up': TrendingUp, videocam: Video, viewport: Maximize, 'volume-high': Volume2, 'volume-mute': VolumeX,
  wallet: Wallet, warning: TriangleAlert, wifi: Wifi,
};

export type IconName = string;

export const Icon: React.FC<{ name: IconName; size?: number; color?: string; style?: StyleProp<ViewStyle> }> = ({ name, size = 20, color, style }) => {
  const Lucide = map[name] ?? map[name.replace(/-(outline|sharp)$/, '')] ?? Circle;
  return <Lucide size={size} color={color} style={style as ViewStyle} />;
};

export default Icon;
