import {
  GlassInput, GlassSelect, GlassButton, GlassTextarea,
} from 'glass-design-system';
import { useFacets } from '../hooks/react-query';
import SnippetFormFieldError from './SnippetFormFieldError';
import TagField from './TagField';
import {
  languageOptions,
  snippetFormClasses,
  type FormField,
  type InputChangeEvent,
  type SnippetFormErrors,
} from './snippetFormUtils';
import { SNIPPET_LIMITS, type SnippetFormValues } from '../types';

type Props = {
  formState: SnippetFormValues;
  errors: SnippetFormErrors;
  isEditing: boolean;
  onInputChange: (event: InputChangeEvent) => void;
  onTagsChange: (tags: string[]) => void;
  tagText: string;
  onTagTextChange: (text: string) => void;
  onBlurField: (field: FormField) => void;
  closeModal: () => void;
};

const SnippetFormMetaFields = ({
  formState,
  errors,
  isEditing,
  onInputChange,
  onTagsChange,
  tagText,
  onTagTextChange,
  onBlurField,
  closeModal,
}: Props) => {
  const { data: facets } = useFacets();

  return (
    <div className={snippetFormClasses.metaCol}>
      <div className={snippetFormClasses.header}>
        <p className={snippetFormClasses.kicker}>
          {isEditing ? 'Refine The Draft' : 'Add To The Library'}
        </p>
        <h1 className={snippetFormClasses.title}>{isEditing ? 'Edit' : 'Create'} snippet</h1>
        <p className={snippetFormClasses.intro}>
          Keep titles crisp and let the code block carry the story.
        </p>
      </div>

      <div className={snippetFormClasses.fieldGroup}>
        <label className={snippetFormClasses.label} htmlFor="snippet-title">
          Title
        </label>
        <GlassInput
          id="snippet-title"
          name="title"
          value={formState.title}
          placeholder="Title"
          maxLength={SNIPPET_LIMITS.title}
          onChange={onInputChange}
          onBlur={() => onBlurField('title')}
        />
        <SnippetFormFieldError message={errors.title} />
      </div>

      <div className={snippetFormClasses.fieldGroup}>
        <label className={snippetFormClasses.label} htmlFor="snippet-description">
          Description
        </label>
        <GlassTextarea
          id="snippet-description"
          name="description"
          placeholder="Description (optional)"
          maxLength={SNIPPET_LIMITS.description}
          onChange={onInputChange}
          onBlur={() => onBlurField('description')}
          rows={4}
          value={formState.description}
        />
        <SnippetFormFieldError message={errors.description} />
      </div>

      <div className={snippetFormClasses.fieldGroup}>
        <label className={snippetFormClasses.label} htmlFor="snippet-language">
          Language
        </label>
        <GlassSelect
          id="snippet-language"
          name="language"
          value={formState.language}
          onChange={onInputChange}
          onBlur={() => onBlurField('language')}
        >
          {languageOptions.map(({ label, value }) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </GlassSelect>
        <SnippetFormFieldError message={errors.language} />
      </div>

      <div className={snippetFormClasses.fieldGroup}>
        <label className={snippetFormClasses.label} htmlFor="snippet-tags">
          Tags
        </label>
        <TagField
          id="snippet-tags"
          tags={formState.tags}
          onTagsChange={onTagsChange}
          text={tagText}
          onTextChange={onTagTextChange}
          known={facets?.tags ?? []}
        />
        <SnippetFormFieldError message={errors.tags} />
      </div>

      <div className={snippetFormClasses.actions}>
        <GlassButton size="lg" variant="primary" type="submit" className="min-w-[10rem] justify-center">
          {isEditing ? 'Update' : 'Create'}
        </GlassButton>
        <GlassButton size="lg" onClick={closeModal} className="min-w-[10rem] justify-center">
          Cancel
        </GlassButton>
      </div>
    </div>
  );
};

export default SnippetFormMetaFields;
