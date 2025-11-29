import * as path from 'node:path';
import { TemplateType } from '../interfaces/email.types';

export const getTemplatePathByType = (type: TemplateType): string => {
  const templateName = `${type}.hbs`;
  const templatePath = path.join(
    path.resolve(),
    `/src/mail/templates/${templateName}`
  );
  return templatePath;
};
