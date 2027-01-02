import { useState } from 'react';
import { useSnippet } from '../hooks/react-query';
import useLastValue from '../hooks/useLastValue';
import { useUpdateSnippetMutation } from '../hooks/useSnippetMutations';
import type { Snippet, SnippetFormValues, SnippetId } from '../types';
import ErrorToast from './ErrorToast';
import SnippetDialog from './SnippetDialog';

type Props = {
  /** The snippet being edited, or null when none is. */
  snippetId: SnippetId | null;
  onSnippetIdChange: (id: SnippetId | null) => void;
};

/**
 * Edits one snippet. The dialog closes as soon as you save, and comes back with
 * what you typed if the save fails.
 */
const SnippetEditor = ({ snippetId, onSnippetIdChange }: Props) => {
  const { data: snippet, error: loadError } = useSnippet(snippetId);
  // What a failed save was trying to store: the form keeps it until it is closed.
  const [draft, setDraft] = useState<Snippet | null>(null);
  const { mutate, error: saveError, reset } = useUpdateSnippetMutation({
    onMutate: () => {
      setDraft(null);
      onSnippetIdChange(null);
    },
    onError: (attempted) => {
      setDraft(attempted);
      onSnippetIdChange(attempted.id);
    },
  });
  const open = snippetId !== null && !loadError;
  const values = useLastValue(open ? draft ?? snippet : null);

  const close = () => {
    setDraft(null);
    reset();
    onSnippetIdChange(null);
  };

  const save = (formValues: SnippetFormValues) => {
    if (values) mutate({ ...values, ...formValues });
  };

  return (
    <>
      {/* The dialog and its editor are only there once someone has asked to edit. */}
      {(open || values) && (
        <SnippetDialog
          open={open}
          isEditing
          defaultValues={open && !draft && !snippet ? null : values}
          error={saveError && `Save failed: ${saveError.message}`}
          onSubmit={save}
          onClose={close}
        />
      )}
      <ErrorToast
        message={snippetId !== null && loadError ? `Could not load snippet: ${loadError.message}` : null}
        onDismiss={() => onSnippetIdChange(null)}
      />
    </>
  );
};

export default SnippetEditor;
