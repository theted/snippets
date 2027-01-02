import { useEffect, useState } from 'react';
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

/** A save that did not go through, with what it was trying to store. */
type FailedSave = { snippet: Snippet; message: string };

/**
 * Edits one snippet. The dialog closes as soon as you save, and comes back with
 * what you typed if the save fails. If another snippet is being edited by then,
 * it waits for that one to be closed.
 */
const SnippetEditor = ({ snippetId, onSnippetIdChange }: Props) => {
  const { data: snippet, error: loadError } = useSnippet(snippetId);
  const [failed, setFailed] = useState<FailedSave[]>([]);
  const forget = (id: SnippetId) => setFailed((saves) => saves.filter((save) => save.snippet.id !== id));
  const { mutate } = useUpdateSnippetMutation({
    onMutate: (saving) => {
      forget(saving.id);
      onSnippetIdChange(null);
    },
    onError: (attempted, error) => {
      forget(attempted.id);
      setFailed((saves) => [...saves, { snippet: attempted, message: error.message }]);
    },
  });
  const draft = failed.find((save) => save.snippet.id === snippetId);
  const open = snippetId !== null && (draft !== undefined || !loadError);
  const values = useLastValue(open ? draft?.snippet ?? snippet : null);

  const waiting = failed[0]?.snippet.id;
  useEffect(() => {
    if (snippetId === null && waiting !== undefined) onSnippetIdChange(waiting);
  }, [snippetId, waiting, onSnippetIdChange]);

  // Only what was on screen is dropped. The dialog can report its closing late, when a save that
  // failed at once has already put a new draft in its place.
  const close = () => {
    setFailed((saves) => saves.filter((save) => save !== draft));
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
          error={draft && `Save failed: ${draft.message}`}
          onSubmit={save}
          onClose={close}
        />
      )}
      <ErrorToast
        message={snippetId !== null && !open && loadError ? `Could not load snippet: ${loadError.message}` : null}
        onDismiss={() => onSnippetIdChange(null)}
      />
    </>
  );
};

export default SnippetEditor;
