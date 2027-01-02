import { useId, useState, type FormEvent, type KeyboardEvent } from 'react';
import CodeEditor from './CodeEditor';
import SnippetFormFieldError from './SnippetFormFieldError';
import SnippetFormMetaFields from './SnippetFormMetaFields';
import { SNIPPET_LIMITS, type SnippetFormValues } from '../types';
import { normalizeTags } from '../utils/tags';
import {
  EMPTY_FORM_STATE,
  getFormErrors,
  getVisibleFormErrors,
  snippetFormClasses,
  type FormField,
  type InputChangeEvent,
} from './snippetFormUtils';

type Props = {
  defaultValues?: Partial<SnippetFormValues>;
  isEditing?: boolean;
  focusContent?: boolean;
  /** Why the last save failed. */
  error?: string | null;
  onSubmit: (values: SnippetFormValues) => void;
  closeModal: () => void;
};

const SnippetForm = ({
  defaultValues,
  isEditing = false,
  focusContent = false,
  error,
  onSubmit,
  closeModal,
}: Props) => {
  // The create and edit forms can both be in the page, in a dialog that has closed.
  const id = useId();
  const [formState, setFormState] = useState<SnippetFormValues>({
    ...EMPTY_FORM_STATE,
    ...defaultValues,
  });
  const [touched, setTouched] = useState<Partial<Record<FormField, boolean>>>({});
  const [submitAttempted, setSubmitAttempted] = useState(false);
  const [tagText, setTagText] = useState('');

  const errors = getFormErrors(formState);
  const visibleErrors = getVisibleFormErrors(errors, touched, submitAttempted);

  const handleInputChange = (event: InputChangeEvent) => {
    const { name, value } = event.target;

    setFormState((currentState) => ({
      ...currentState,
      [name as FormField]: value,
    }));
  };

  const handleBlurField = (field: FormField) => {
    setTouched((currentTouched) => ({
      ...currentTouched,
      [field]: true,
    }));
  };

  const handleCodeChange = (value: string) => {
    setFormState((currentState) => ({
      ...currentState,
      content: value,
    }));
  };

  const handleTagsChange = (tags: string[]) => {
    setFormState((currentState) => ({ ...currentState, tags }));
  };

  const handleSubmit = () => {
    setSubmitAttempted(true);

    if (Object.keys(errors).length > 0) {
      return;
    }

    // Ctrl+Enter from the tag field saves before the last tag has been added.
    onSubmit({ ...formState, tags: normalizeTags([...formState.tags, tagText]).slice(0, SNIPPET_LIMITS.tags) });
  };

  const handleFormSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    handleSubmit();
  };

  const handleFormKeyDown = (event: KeyboardEvent<HTMLFormElement>) => {
    if (event.ctrlKey && event.key === 'Enter') {
      event.preventDefault();
      handleSubmit();
    }
  };

  return (
    // Ctrl+Enter from any field submits. The keys come up from the fields inside.
    // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
    <form onSubmit={handleFormSubmit} onKeyDown={handleFormKeyDown}>
      <div className={snippetFormClasses.grid}>
        {/* Holds the dialog's first focus for the editor, which is not there yet. A field
            focused in the meantime would count as left empty. */}
        <div
          className={`${snippetFormClasses.codeCol} outline-none`}
          {...(focusContent && { tabIndex: -1, 'data-autofocus': true })}
        >
          <label className={snippetFormClasses.label} htmlFor={`${id}-content`}>
            Code
          </label>
          <CodeEditor
            id={`${id}-content`}
            value={formState.content}
            onChange={(value) => {
              handleCodeChange(value);
              handleBlurField('content');
            }}
            language={formState.language}
            autoFocus={focusContent}
            minHeight="20rem"
            maxHeight="800px"
            height="100%"
            className="flex-1 max-h-[800px]"
            onSubmit={handleSubmit}
          />
          <SnippetFormFieldError message={visibleErrors.content} />
        </div>

        <SnippetFormMetaFields
          id={id}
          formState={formState}
          errors={visibleErrors}
          isEditing={isEditing}
          error={error}
          onInputChange={handleInputChange}
          onTagsChange={handleTagsChange}
          tagText={tagText}
          onTagTextChange={setTagText}
          onBlurField={handleBlurField}
          closeModal={closeModal}
        />
      </div>
    </form>
  );
};

export default SnippetForm;
