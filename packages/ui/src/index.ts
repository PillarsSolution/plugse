// Componentes do Plugse: React fino sobre as classes pl-* do design system (brand/).
// Importe também os estilos uma vez no app: import "@plugse/ui/styles.css".
export { cx } from "./cx";
export { Icon, type IconName } from "./components/icons";
export { Button, buttonClass, type ButtonProps, type ButtonVariant } from "./components/button";
export { Field, type FieldProps } from "./components/field";
export { Badge, Tag, type BadgeTone } from "./components/badge";
export { Avatar, initials } from "./components/avatar";
export { MatchScore } from "./components/match-score";
export { CandidateCard, type CandidateCardProps } from "./components/candidate-card";
export {
  JobCard,
  JobMeta,
  type JobCardProps,
  type JobMetaItem,
  type JobStat,
} from "./components/job-card";
export { Board, Column } from "./components/kanban";
export { Table, PersonCell } from "./components/table";
export { Tabs, TabsList, TabsTrigger, TabsContent } from "./components/tabs";
export { Segmented, type SegmentedOption } from "./components/segmented";
export { Modal, ModalClose, type ModalProps } from "./components/modal";
export { Toast, ToastProvider, type ToastProps, type ToastTone } from "./components/toast";
export { Sidebar, type NavGroup, type NavItem } from "./components/sidebar";
