import { useState } from 'react';
import { GlassDialog } from 'glass-design-system';
import type { SnippetFormValues } from '../types';
import SnippetForm from './SnippetForm';
import { SpinFigure } from './Spinner';

type Props = {
  open: boolean;
  isEditing?: boolean;
  /** What the form starts from. Null while the snippet to edit is still loading. */
  defaultValues?: Partial<SnippetFormValues> | null;
  /** Why the last save failed. */
  error?: string | null;
  onSubmit: (values: SnippetFormValues) => void;
  onClose: () => void;
};

/** The snippet form, in a dialog. Every opening starts a fresh form. */
const SnippetDialog = ({
  open, isEditing = false, defaultValues = {}, error, onSubmit, onClose,
}: Props) => {
  const [openings, setOpenings] = useState({ open, count: 0 });
  if (openings.open !== open) setOpenings({ open, count: openings.count + (open ? 1 : 0) });

  return (
    <GlassDialog
      open={open}
      onClose={onClose}
      title={isEditing ? 'Edit snippet' : 'Create snippet'}
      className="editor-dialog"
    >
      {defaultValues ? (
        <SnippetForm
          key={openings.count}
          defaultValues={defaultValues}
          isEditing={isEditing}
          focusContent={!isEditing}
          error={error}
          onSubmit={onSubmit}
          closeModal={onClose}
        />
      ) : (
        <div className="results-empty"><SpinFigure /></div>
      )}
    </GlassDialog>
  );
};

export default SnippetDialog;
