import { SPRING_BOOT_BACKEND_FILES } from './springBootBackend';
import { SPRING_BOOT_TEMPLATE_FILES } from './springBootTemplates';
import type { SourceFileEntry } from '../types';

export const ALL_SPRING_BOOT_FILES: SourceFileEntry[] = [
  ...SPRING_BOOT_BACKEND_FILES,
  ...SPRING_BOOT_TEMPLATE_FILES,
];
