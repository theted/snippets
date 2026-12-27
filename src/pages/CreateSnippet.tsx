import React, { useState, useImperativeHandle, forwardRef } from 'react';
import { useQueryClient, useMutation } from '@tanstack/react-query';
import { post } from '../utils/api';
import { GlassButton } from 'glass-design-system';
import SnippetForm from '../components/SnippetForm';
// eslint-disable-next-line import/no-named-as-default
import Modal from '../components/Modal';
import { CreateSnippet as CreateSnippetInput, Snippet, SnippetFormValues } from '../types';
import { invalidateSnippetQueries } from '../utils/snippetQueryCache';
import Toast from '../components/Toast';
import Icon from '../components/Icon';
import { useSnippetPermissions } from '../contexts/authContext';

export type CreateSnippetHandle = { open: () => void };

const CreateSnippet = forwardRef<CreateSnippetHandle>((_, ref) => {
  const queryClient = useQueryClient();
  const { canCreate } = useSnippetPermissions();
  const [isFormVisible, setIsFormVisible] = useState<boolean>(false);
  const {
    mutate: createSnippet,
    error: createError,
    reset: resetCreate,
    isPending: isSaving,
  } = useMutation({
    mutationFn: (data: CreateSnippetInput) => post<Snippet, CreateSnippetInput>('snippets', data),
    onSuccess: async () => {
      setIsFormVisible(false);
      await invalidateSnippetQueries(queryClient);
    },
  });

  const closeModal = () => setIsFormVisible(false);

  // The form stays open until the save succeeds, so a failure never costs the code.
  const onSubmit = (formValues: SnippetFormValues) => {
    if (!isSaving) createSnippet(formValues);
  };

  const openModal = () => setIsFormVisible(canCreate);

  useImperativeHandle(ref, () => ({ open: openModal }));

  // Always render the button so the toolbar layout never shifts when the
  // modal opens — previously the button was replaced by the modal, causing
  // the toolbar to reflow (the main "yank" on open/close).
  return (
    <>
      <GlassButton
        size="lg"
        variant="primary"
        onClick={openModal}
        disabled={!canCreate}
        title={canCreate ? undefined : 'Sign in with Google to create snippets'}
      >
        <Icon name="plus" />
        <span>Create snippet</span>
      </GlassButton>
      {isFormVisible && (
        <Modal closeModal={closeModal}>
          <SnippetForm
            onSubmit={onSubmit}
            closeModal={closeModal}
            focusContent
          />
        </Modal>
      )}
      {createError instanceof Error && (
        <Toast
          variant="error"
          message={`Could not save snippet: ${createError.message}`}
          onDismiss={resetCreate}
        />
      )}
    </>
  );
});

export default CreateSnippet;
