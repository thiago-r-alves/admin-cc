import React, { useEffect, useMemo, useRef, useState } from 'react';
import ImageModal from './ImageModal';
import CacambaMetaModal from './CacambaMetaModal';
import ActionConfirmModal from './ActionConfirmModal';
import ClientOrdersFooter from './clientOrdersModal/ClientOrdersFooter';
import ClientOrdersList from './clientOrdersModal/ClientOrdersList';
import ClientOrdersModalHeader from './clientOrdersModal/ClientOrdersModalHeader';
import ClientOrdersSummary from './clientOrdersModal/ClientOrdersSummary';
import { useClientOrdersModal } from './clientOrdersModal/useClientOrdersModal';
import type {
  ClientOrdersHistoryFilters,
  ClientOrdersHistoryLocal,
  ClientOrdersHistoryStatus,
  ClientOrdersHistoryType,
  ClientOrdersModalProps,
} from './clientOrdersModal/types';
import CacambaList from './CacambaList';
import ToastPopup from './ToastPopup';
import type { ICacamba, IClosureGroup, OrderType } from '../interfaces';
import { cn } from '../utils/cn';
import { twComponent } from '../utils/twComponent';
import { normalizeBrazilianWhatsAppNumber, normalizeEmailAddress } from '../utils/whatsapp';
import { apiUrl, authFetch } from '../services/api';

const ModalOverlay = twComponent('div', 'fixed inset-0 z-[1100] flex items-center justify-center bg-gray-900/70 p-4 max-md:p-0');
const EditCacambaModal = React.lazy(() => import('./EditCacambaModal'));

const ModalContent = twComponent(
  'div',
  'flex max-h-[min(92dvh,860px)] w-[min(1120px,94vw)] flex-col overflow-hidden rounded-lg border border-gray-200 bg-white shadow-[0_24px_70px_rgba(15,23,42,0.2)] max-md:h-dvh max-md:max-h-dvh max-md:w-screen max-md:rounded-none',
);

const ModalBody = twComponent('div', 'flex min-h-0 flex-1 flex-col overflow-hidden bg-[#f8fafc]');

const Stepper = twComponent('div', 'flex flex-wrap items-center gap-2');

const StepItem = twComponent<'div', { $active: boolean; $done: boolean }>(
  'div',
  '',
  ({ $active, $done }) =>
    cn(
      'inline-flex min-h-9 min-w-0 flex-1 items-center gap-2 rounded-full border px-3 py-[0.45rem] max-[640px]:flex-[1_1_100%]',
      $active && 'border-brand bg-brand-soft text-brand',
      !$active && $done && 'border-green-300 bg-green-50 text-green-800',
      !$active && !$done && 'border-gray-200 bg-white text-gray-500',
    ),
);

const StepLabel = twComponent('div', 'text-[0.68rem] font-black uppercase tracking-[0.05em]');

const StepTitle = twComponent('div', 'truncate text-[0.82rem] font-black');

const SecondaryButton = twComponent(
  'button',
  'min-h-[38px] cursor-pointer rounded-lg border border-gray-300 bg-white px-[0.9rem] py-[0.55rem] text-[0.78rem] font-black text-gray-700 hover:border-[#e30613] hover:bg-rose-50 hover:text-[#e30613]',
);

const StageBody = twComponent('div', 'flex min-h-0 flex-1 flex-col overflow-hidden');

const ClosureWorkspace = twComponent(
  'div',
  'grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)_280px] gap-4 p-4 max-[980px]:grid-cols-1 max-[980px]:overflow-y-auto max-[640px]:p-3',
);

const ClosureMain = twComponent(
  'section',
  'flex min-h-0 flex-col overflow-hidden rounded-ui-lg border border-gray-200 bg-white shadow-[0_8px_22px_rgba(15,23,42,0.04)] max-[980px]:min-h-[420px]',
);

const ClosureMainHeader = twComponent('div', 'flex-none border-b border-gray-100 px-4 py-3');

const ClosureAside = twComponent(
  'aside',
  'flex min-h-0 flex-col gap-3 overflow-y-auto rounded-ui-lg border border-gray-200 bg-white p-3 shadow-[0_8px_22px_rgba(15,23,42,0.04)] max-[980px]:overflow-visible',
);

const PaymentPanel = twComponent('div', 'grid gap-3 border-t border-gray-100 pt-3');

const PanelTitle = twComponent('h3', 'm-0 text-[0.78rem] font-black uppercase tracking-[0.05em] text-gray-500');

const GroupsLayout = twComponent(
  'div',
  'grid min-h-0 flex-1 grid-cols-[300px_minmax(0,1fr)] gap-4 px-5 pb-5 pt-4 max-[900px]:grid-cols-1 max-sm:px-3',
);

const GroupList = twComponent('div', 'min-h-0 overflow-auto rounded-ui-lg border border-gray-200 bg-white shadow-[0_8px_22px_rgba(15,23,42,0.04)]');

const GroupItem = twComponent<'button', { $active: boolean }>(
  'button',
  '',
  ({ $active }) =>
    cn(
      'w-full cursor-pointer border-0 border-b border-gray-100 px-4 py-3 text-left transition hover:bg-gray-50',
      $active ? 'bg-brand-soft ring-1 ring-inset ring-brand-border' : 'bg-white',
    ),
);

const GroupDetail = twComponent(
  'div',
  'flex min-h-0 flex-col gap-4 overflow-y-auto rounded-ui-lg border border-gray-200 bg-[#f8fafc] p-4 shadow-[0_8px_22px_rgba(15,23,42,0.04)] max-sm:p-3',
);

const DetailSection = twComponent('section', 'rounded-ui-lg border border-gray-200 bg-white p-4 shadow-[0_6px_18px_rgba(15,23,42,0.035)]');

const DetailSectionHeader = twComponent('div', 'mb-3 flex flex-wrap items-start justify-between gap-3');

const DetailTitle = twComponent('h3', 'm-0 text-[1rem] font-black text-gray-950');

const DetailSubtitle = twComponent('p', 'm-0 mt-1 text-[0.78rem] font-bold text-gray-500');

const DetailPill = twComponent('span', 'inline-flex min-h-8 items-center rounded-full border border-brand-border bg-brand-soft px-3 text-[0.72rem] font-black uppercase tracking-[0.04em] text-brand');

const DetailStatsGrid = twComponent('div', 'grid grid-cols-3 gap-2 max-[1180px]:grid-cols-2 max-sm:grid-cols-1');

const DetailStat = twComponent('div', 'rounded-lg border border-gray-100 bg-gray-50 px-3 py-2');

const DetailLabel = twComponent('div', 'text-[0.68rem] font-black uppercase tracking-[0.04em] text-gray-500');

const DetailValue = twComponent('div', 'mt-1 break-words text-[0.95rem] font-black text-gray-950');

const InvoiceRow = twComponent('div', 'grid gap-[0.6rem]');

const InvoiceInput = twComponent(
  'input',
  'min-h-10 flex-1 rounded-md border border-red-200 px-[0.65rem] py-[0.55rem]',
);

const SaveInvoiceButton = twComponent(
  'button',
  'min-h-10 cursor-pointer rounded-md border border-[#e30613] bg-[#e30613] px-[0.8rem] font-extrabold text-white',
);

const ReceiptOverlay = twComponent(
  'div',
  'fixed inset-0 z-[1200] flex items-center justify-center bg-gray-900/60 p-4',
);

const ReceiptDialog = twComponent(
  'form',
  'flex w-[min(460px,92vw)] flex-col gap-4 rounded-lg border border-red-100 bg-white p-5 shadow-[0_24px_70px_rgba(15,23,42,0.28)]',
);

const ReceiptInput = twComponent(
  'input',
  'box-border min-h-11 w-full rounded-md border border-red-200 px-[0.75rem] py-2 text-[0.92rem] text-gray-900 focus:border-brand focus:outline-none focus:ring-3 focus:ring-brand-focus',
);

const HighlightButton = twComponent(
  'button',
  'min-h-10 cursor-pointer rounded-lg border border-[#e30613] bg-[#e30613] px-[0.9rem] py-[0.55rem] text-[0.78rem] font-black text-white hover:border-red-700 hover:bg-red-700',
);

const ActionButtonsRow = twComponent('div', 'flex flex-wrap gap-[0.6rem]');

const PrimaryActionsRow = twComponent('div', 'flex flex-wrap gap-[0.6rem]');

const GroupItemHeader = twComponent('div', 'mb-1 flex items-start justify-between gap-2');

const GroupItemTitle = twComponent('div', 'text-[0.95rem] font-black text-gray-950');

const GroupItemDate = twComponent('div', 'whitespace-nowrap text-[0.75rem] font-bold text-gray-500');

const GroupItemMeta = twComponent('div', 'mt-2 flex flex-wrap items-center gap-2');

const GroupItemChip = twComponent('span', 'rounded-full border border-gray-200 bg-gray-50 px-2 py-1 text-[0.66rem] font-black uppercase tracking-[0.04em] text-gray-700');

const GroupItemPreview = twComponent('div', 'truncate text-[0.78rem] font-semibold text-gray-600');

const CacambasSectionHeader = twComponent('div', 'mb-3 flex flex-wrap items-center justify-between gap-2');

const PaymentMethodRow = twComponent('div', 'grid grid-cols-2 gap-2');

const PaymentMethodButton = twComponent<'button', { $active: boolean }>(
  'button',
  '',
  ({ $active }) =>
    cn(
      'min-h-[42px] cursor-pointer rounded-lg border font-black',
      $active ? 'border-brand bg-brand-soft text-brand' : 'border-gray-200 bg-white text-gray-600',
    ),
);

const HistoryControls = twComponent('div', 'flex flex-col gap-3 px-5 pt-4');

const HistoryTypeTabs = twComponent('div', 'grid grid-cols-3 gap-2 max-sm:grid-cols-1');

const HistoryTypeButton = twComponent<'button', { $active: boolean }>(
  'button',
  '',
  ({ $active }) =>
    cn(
      'min-h-10 cursor-pointer rounded-md border text-[0.78rem] font-black uppercase',
      $active ? 'border-brand bg-brand-soft text-brand' : 'border-gray-200 bg-white text-gray-700',
    ),
);

const HistoryFilterGrid = twComponent(
  'div',
  'grid grid-cols-[repeat(5,minmax(130px,1fr))_auto] items-end gap-[0.65rem] max-[980px]:grid-cols-2 max-sm:grid-cols-1',
);

const HistoryField = twComponent(
  'label',
  'flex min-w-0 flex-col gap-[0.3rem] text-[0.72rem] font-black uppercase text-gray-600',
);

const HistoryInput = twComponent(
  'input',
  'box-border min-h-[38px] w-full rounded-md border border-gray-200 bg-white px-[0.65rem] py-2 text-[0.85rem] text-gray-900 focus:border-brand focus:outline-none focus:ring-3 focus:ring-brand-focus',
);

const HistorySelect = twComponent(
  'select',
  'box-border min-h-[38px] w-full rounded-md border border-gray-200 bg-white px-[0.65rem] py-2 text-[0.85rem] text-gray-900 focus:border-brand focus:outline-none focus:ring-3 focus:ring-brand-focus',
);

const ClearFiltersButton = twComponent(
  'button',
  'min-h-[38px] cursor-pointer whitespace-nowrap rounded-md border border-gray-300 bg-white px-[0.9rem] py-[0.55rem] text-[0.78rem] font-black text-gray-700 hover:border-[#e30613] hover:bg-rose-50 hover:text-[#e30613] max-[980px]:w-full',
);

const PixInfoInput = twComponent(
  'textarea',
  'box-border min-h-[84px] w-full resize-y rounded-lg border border-gray-200 bg-white p-3 text-[0.86rem] text-gray-900 focus:border-brand focus:outline-none focus:ring-3 focus:ring-brand-focus',
);

const EmptyState = twComponent(
  'div',
  'rounded-md border border-dashed border-gray-300 bg-white p-4 text-[0.92rem] text-gray-500',
);

const InlineFeedback = twComponent<'div', { $tone: 'success' | 'error' }>(
  'div',
  '',
  ({ $tone }) =>
    cn(
      'mx-5 rounded-lg border px-[0.9rem] py-3 text-[0.88rem] font-extrabold',
      $tone === 'success'
        ? 'border-green-300 bg-green-50 text-green-800'
        : 'border-red-300 bg-red-50 text-red-800',
    ),
);

type ClosureStep = 'select' | 'invoice' | 'paid';

const formatGroupReferenceDate = (
  status: 'nota_fiscal_pendente' | 'pix_pendente' | 'paga',
  createdAt?: string,
  updatedAt?: string,
) => {
  const sourceDate = (status === 'paga' ? updatedAt : createdAt) || createdAt;
  if (!sourceDate) return '-';
  const parsed = new Date(sourceDate);
  return Number.isNaN(parsed.getTime()) ? '-' : parsed.toLocaleDateString('pt-BR');
};

const formatCurrency = (value: number) =>
  value.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });

const getGroupDisplayNumber = (
  group: { clientSequenceNumber?: number },
  index: number,
  total: number,
) => {
  if (typeof group.clientSequenceNumber === 'number' && Number.isFinite(group.clientSequenceNumber)) {
    return group.clientSequenceNumber;
  }
  return total - index;
};

const getGroupTotal = (group: IClosureGroup | null) =>
  (group?.cacambaIds || []).reduce((sum, cacamba) => {
    const price = Number(cacamba.price);
    return Number.isFinite(price) ? sum + price : sum;
  }, 0);

const formatPixInfoPreview = (pixInfo?: string) => pixInfo?.trim() || 'Sem informações adicionadas';

const historyTypeOptions: Array<{ value: ClientOrdersHistoryType; label: string }> = [
  { value: 'all', label: 'Todos os pedidos' },
  { value: 'retirada', label: 'Retiradas' },
  { value: 'entrega', label: 'Entregas' },
];

const ClientOrdersModal: React.FC<ClientOrdersModalProps> = ({
  client,
  onClose,
  startDate,
  endDate,
  type,
  initialType,
  closureMode = false,
  viewMode = 'create_closure',
  paymentStatus = 'all',
  onClosureStateChanged,
  onInitialContentReady,
}) => {
  const [step, setStep] = useState<ClosureStep>('select');
  const [showHistory, setShowHistory] = useState(false);
  const [historyType, setHistoryType] = useState<ClientOrdersHistoryType>(
    () => initialType ?? type ?? 'all',
  );
  const [historyStartDate, setHistoryStartDate] = useState(startDate || '');
  const [historyEndDate, setHistoryEndDate] = useState(endDate || '');
  const [historyStatus, setHistoryStatus] = useState<ClientOrdersHistoryStatus>('all');
  const [historyLocal, setHistoryLocal] = useState<ClientOrdersHistoryLocal>('all');
  const [historySearch, setHistorySearch] = useState('');
  const [invoiceFeedback, setInvoiceFeedback] = useState<{
    tone: 'success' | 'error';
    message: string;
  } | null>(null);
  const [toastFeedback, setToastFeedback] = useState<{
    tone: 'success' | 'error' | 'info';
    message: string;
  } | null>(null);
  const [pendingReturn, setPendingReturn] = useState<{
    group: IClosureGroup;
    cacambas: ICacamba[];
  } | null>(null);
  const [selectedPendingReturnIds, setSelectedPendingReturnIds] = useState<string[]>([]);
  const [receiptGroup, setReceiptGroup] = useState<IClosureGroup | null>(null);
  const [receiptRecipientName, setReceiptRecipientName] = useState('');
  const [isDownloadingReceipt, setIsDownloadingReceipt] = useState(false);
  const [receiptClientNames, setReceiptClientNames] = useState<string[]>([]);
  const [isReceiptNameFocused, setIsReceiptNameFocused] = useState(false);
  const [editingPixInfoGroup, setEditingPixInfoGroup] = useState<IClosureGroup | null>(null);
  const [editingCacamba, setEditingCacamba] = useState<{
    cacamba: ICacamba;
    orderType: OrderType;
  } | null>(null);
  const [isReturningCacamba, setIsReturningCacamba] = useState(false);
  const shouldCloseOnMouseUpRef = useRef(false);
  const isHistoryMode = !closureMode;
  const receiptNameSuggestions = useMemo(
    () => Array.from(new Set([...receiptClientNames, client.clientName, client.contactName].map((name) => String(name || '').trim()).filter(Boolean))),
    [client.clientName, client.contactName, receiptClientNames],
  );
  const receiptNameOptions = useMemo(
    () => receiptNameSuggestions.map((name) => ({ value: name, label: name })),
    [receiptNameSuggestions],
  );
  const filteredReceiptNameOptions = useMemo(() => {
    const query = receiptRecipientName.trim().toLocaleLowerCase();
    return receiptNameOptions
      .filter((option) => !query || option.label.toLocaleLowerCase().includes(query))
      .slice(0, 8);
  }, [receiptNameOptions, receiptRecipientName]);

  useEffect(() => {
    if (!receiptGroup) return;
    let active = true;
    void authFetch(`${apiUrl}/clients`)
      .then((response) => response.json())
      .then((data) => {
        if (!active) return;
        const clients = Array.isArray(data) ? data : data?.clients || data?.items || [];
        setReceiptClientNames(clients.map((item: { clientName?: string }) => item.clientName || '').filter(Boolean));
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [receiptGroup]);
  const historyFilters = useMemo<ClientOrdersHistoryFilters>(
    () => ({
      type: historyType,
      startDate: historyStartDate || undefined,
      endDate: historyEndDate || undefined,
      status: historyStatus,
      local: historyLocal,
      q: historySearch,
    }),
    [historyEndDate, historyLocal, historySearch, historyStartDate, historyStatus, historyType],
  );
  const hasHistoryFilters =
    historyType !== 'all' ||
    Boolean(historyStartDate) ||
    Boolean(historyEndDate) ||
    historyStatus !== 'all' ||
    historyLocal !== 'all' ||
    Boolean(historySearch.trim());

  const {
    orders,
    currentClosureGroup,
    closureGroups,
    selectedGroupId,
    setSelectedGroupId,
    selectedGroup,
    invoiceNumber,
    setInvoiceNumber,
    pixInfo,
    setPixInfo,
    paymentMethod,
    setPaymentMethod,
    isEditingInvoice,
    setIsEditingInvoice,
    modalImage,
    setModalImage,
    selectedCacambaIds,
    isSubmittingPayment,
    isLoadingHistory,
    isInitialOrdersLoading,
    hasLoadedInitialClosureGroups,
    cacambaMetaModal,
    setCacambaMetaModal,
    clientTotal,
    selectedTotal,
    fetchExistingClosureGroups,
    toggleSelectCacamba,
    handleUpdateCacambaMeta,
    handleUpdateCacambaFull,
    handleDownload,
    downloadExistingClosureGroup,
    downloadClosureReceipt,
    shareClosureGroupOnWhatsApp,
    shareClosureGroupByEmail,
    saveInvoiceForGroup,
    savePixInfoForGroup,
    markPixGroupPaid,
    returnCacambaToPending,
  } = useClientOrdersModal({
    client,
    startDate,
    endDate,
    type,
    historyFilters: isHistoryMode ? historyFilters : undefined,
    closureMode,
    viewMode,
    paymentStatus,
    onClosureStateChanged,
  });

  const isGeneratedNotesView = viewMode === 'generated_notes';
  const isMetadataPendingView = closureMode && paymentStatus === 'metadata_pending';
  const fetchExistingClosureGroupsRef = useRef(fetchExistingClosureGroups);

  useEffect(() => {
    fetchExistingClosureGroupsRef.current = fetchExistingClosureGroups;
  }, [fetchExistingClosureGroups]);

  const displayedGroup = useMemo(() => {
    if (showHistory && selectedGroup) return selectedGroup;
    return currentClosureGroup || selectedGroup || null;
  }, [currentClosureGroup, selectedGroup, showHistory]);

  useEffect(() => {
    setSelectedPendingReturnIds([]);
  }, [displayedGroup?._id]);

  useEffect(() => {
    if (displayedGroup?.paymentMethod === 'pix') {
      setPixInfo(displayedGroup.pixInfo || '');
    }
  }, [displayedGroup?._id, displayedGroup?.paymentMethod, displayedGroup?.pixInfo, setPixInfo]);

  const stepItems = [
    { key: 'select' as const, label: 'Etapa 1', title: 'Selecionar caçambas' },
    { key: 'invoice' as const, label: 'Etapa 2', title: 'Grupo gerado' },
    { key: 'paid' as const, label: 'Etapa 3', title: 'Pagamento concluído' },
  ];

  const stepIndex = stepItems.findIndex((item) => item.key === step);

  useEffect(() => {
    if (!closureMode) return;

    if (isGeneratedNotesView) {
      setStep('paid');
      setShowHistory(true);
      setIsEditingInvoice(false);
      void fetchExistingClosureGroupsRef.current('all');
      return;
    }

    if (paymentStatus === 'paid') {
      setStep('paid');
      setShowHistory(true);
      setIsEditingInvoice(false);
      void fetchExistingClosureGroupsRef.current('paga');
      return;
    }

    if (paymentStatus === 'invoice_pending') {
      setStep('invoice');
      setShowHistory(true);
      setIsEditingInvoice(false);
      void fetchExistingClosureGroupsRef.current('nota_fiscal_pendente');
      return;
    }

    if (paymentStatus === 'pix_pending') {
      setStep('invoice');
      setShowHistory(true);
      setIsEditingInvoice(false);
      void fetchExistingClosureGroupsRef.current('pix_pendente');
      return;
    }

    setStep('select');
    setShowHistory(false);
    setIsEditingInvoice(false);
  }, [closureMode, isGeneratedNotesView, paymentStatus, setIsEditingInvoice]);

  const requiresInitialClosureGroups =
    isGeneratedNotesView ||
    (closureMode && ['paid', 'invoice_pending', 'pix_pending'].includes(paymentStatus));
  const isInitialContentLoading =
    Boolean(isInitialOrdersLoading) ||
    (requiresInitialClosureGroups && hasLoadedInitialClosureGroups === false);

  useEffect(() => {
    if (!isInitialContentLoading) {
      onInitialContentReady?.();
    }
  }, [isInitialContentLoading, onInitialContentReady]);

  if (isInitialContentLoading) return null;

  const handleGenerateClosure = async () => {
    try {
      setInvoiceFeedback(null);
      const createdGroup = await handleDownload();
      if (createdGroup) {
        setShowHistory(false);
        setStep('invoice');
        setInvoiceNumber('');
        setIsEditingInvoice(false);
      }
    } catch (error) {
      setInvoiceFeedback({
        tone: 'error',
        message:
          error instanceof Error ? error.message : 'Não foi possível gerar o fechamento.',
      });
    }
  };

  const handleClearHistoryFilters = () => {
    setHistoryType('all');
    setHistoryStartDate('');
    setHistoryEndDate('');
    setHistoryStatus('all');
    setHistoryLocal('all');
    setHistorySearch('');
  };

  const handleSaveInvoice = async () => {
    if (!displayedGroup?._id) return;

    const wasPaid = displayedGroup.status === 'paga';
    try {
      await saveInvoiceForGroup(displayedGroup._id, invoiceNumber);
      if (!wasPaid) {
        await fetchExistingClosureGroups('all');
      }
      setInvoiceNumber('');
      setShowHistory(true);
      setStep('paid');
      setInvoiceFeedback(null);
      if (wasPaid) {
        setToastFeedback({
          tone: 'success',
          message: 'Nota fiscal atualizada com sucesso.',
        });
      }
    } catch (error) {
      setInvoiceFeedback({
        tone: 'error',
        message:
          error instanceof Error ? error.message : 'Não foi possível salvar a nota fiscal.',
      });
    }
  };

  const handleSavePixInfo = async () => {
    const targetGroup = editingPixInfoGroup || displayedGroup;
    if (!targetGroup?._id) return;

    try {
      setInvoiceFeedback(null);
      await savePixInfoForGroup(targetGroup._id, pixInfo);
      setEditingPixInfoGroup(null);
      setToastFeedback({
        tone: 'success',
        message: 'Informações do Pix salvas com sucesso.',
      });
    } catch (error) {
      setInvoiceFeedback({
        tone: 'error',
        message:
          error instanceof Error ? error.message : 'Não foi possível salvar as informações do Pix.',
      });
    }
  };

  const handleConfirmReturnToPending = async () => {
    if (!pendingReturn) return;

    try {
      setIsReturningCacamba(true);
      setInvoiceFeedback(null);
      for (const cacamba of pendingReturn.cacambas) {
        await returnCacambaToPending(pendingReturn.group._id, cacamba._id);
      }
      const returnedCount = pendingReturn.cacambas.length;
      setToastFeedback({
        tone: 'success',
        message: returnedCount === 1
          ? `Caçamba #${pendingReturn.cacambas[0].numero} voltou para pendente.`
          : `${returnedCount} caçambas voltaram para pendente.`,
      });
      setSelectedPendingReturnIds([]);
      setPendingReturn(null);
    } catch (error) {
      setInvoiceFeedback({
        tone: 'error',
        message:
          error instanceof Error ? error.message : 'Não foi possível voltar a caçamba para pendente.',
      });
    } finally {
      setIsReturningCacamba(false);
    }
  };

  const togglePendingReturnSelection = (cacamba: ICacamba, checked: boolean) => {
    setSelectedPendingReturnIds((current) =>
      checked
        ? Array.from(new Set([...current, cacamba._id]))
        : current.filter((id) => id !== cacamba._id),
    );
  };

  const handleMarkPixPaid = async (group: IClosureGroup) => {
    try {
      setInvoiceFeedback(null);
      await markPixGroupPaid(group._id);
      setStep('paid');
      setToastFeedback({ tone: 'success', message: 'Pagamento Pix confirmado com sucesso.' });
    } catch (error) {
      setInvoiceFeedback({
        tone: 'error',
        message: error instanceof Error ? error.message : 'Não foi possível confirmar o Pix.',
      });
    }
  };

  const handleConfirmReceiptDownload = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const recipientName = receiptRecipientName.trim();
    if (!receiptGroup || !recipientName) return;

    try {
      setIsDownloadingReceipt(true);
      setInvoiceFeedback(null);
      await downloadClosureReceipt(receiptGroup, recipientName);
      setReceiptGroup(null);
      setReceiptRecipientName('');
      setToastFeedback({ tone: 'success', message: 'Recibo baixado com sucesso.' });
    } catch (error) {
      setInvoiceFeedback({
        tone: 'error',
        message: error instanceof Error ? error.message : 'Não foi possível baixar o recibo.',
      });
    } finally {
      setIsDownloadingReceipt(false);
    }
  };

  const handleShareOnWhatsApp = async (group: IClosureGroup) => {
    try {
      setInvoiceFeedback(null);
      await shareClosureGroupOnWhatsApp(group);
      setToastFeedback({
        tone: 'success',
        message: 'PDF baixado. Anexe-o no chat e envie a mensagem preparada.',
      });
    } catch (error) {
      setInvoiceFeedback({
        tone: 'error',
        message: error instanceof Error ? error.message : 'Não foi possível abrir o WhatsApp.',
      });
    }
  };

  const handleShareByEmail = async (group: IClosureGroup) => {
    try {
      setInvoiceFeedback(null);
      await shareClosureGroupByEmail(group);
      setToastFeedback({
        tone: 'success',
        message: 'PDF baixado. Anexe-o no email aberto e envie a mensagem preparada.',
      });
    } catch (error) {
      setInvoiceFeedback({
        tone: 'error',
        message: error instanceof Error ? error.message : 'Não foi possível abrir o email.',
      });
    }
  };

  const renderGroupDetails = (group: IClosureGroup | null) => {
    if (!group) {
      return (
        <EmptyState>
          {isLoadingHistory
            ? 'Carregando grupos anteriores...'
            : 'Nenhum grupo de fechamento disponível para este cliente.'}
        </EmptyState>
      );
    }

    const canShareOnWhatsApp = Boolean(normalizeBrazilianWhatsAppNumber(client.contactNumber));
    const canShareByEmail = Boolean(normalizeEmailAddress(client.email));
    const isFinalizedPixGroup = group.paymentMethod === 'pix' && group.status === 'paga';
    const groupNumber = getGroupDisplayNumber(group, 0, closureGroups.length || 1);
    const paymentLabel = group.paymentMethod === 'pix' ? 'Pix' : 'Nota fiscal';
    const groupDate = formatGroupReferenceDate(group.status, group.createdAt, group.updatedAt);
    const groupTotal = formatCurrency(group.totalAmount ?? getGroupTotal(group));

    return (
      <>
        <DetailSection>
          <DetailSectionHeader>
            <div>
              <DetailTitle>{group.paymentMethod === 'pix' ? 'Detalhes do Pix' : 'Detalhes da nota fiscal'}</DetailTitle>
              <DetailSubtitle>
                Grupo #{groupNumber} • {groupDate}
              </DetailSubtitle>
            </div>
            <DetailPill>{paymentLabel}</DetailPill>
          </DetailSectionHeader>

          <DetailStatsGrid>
            <DetailStat>
              <DetailLabel>{group.paymentMethod === 'pix' ? 'Total' : 'Valor total da nota:'}</DetailLabel>
              <DetailValue>{groupTotal}</DetailValue>
            </DetailStat>
            <DetailStat>
              <DetailLabel>Pagamento</DetailLabel>
              <DetailValue>{paymentLabel}</DetailValue>
            </DetailStat>
            {group.paymentMethod === 'pix' ? (
              <DetailStat>
                <DetailLabel>Pix</DetailLabel>
                <DetailValue>{formatPixInfoPreview(group.pixInfo)}</DetailValue>
              </DetailStat>
            ) : (
              <DetailStat>
                <DetailLabel>Nota fiscal</DetailLabel>
                <DetailValue>NF atual: {group.invoiceNumber || '-'}</DetailValue>
              </DetailStat>
            )}
          </DetailStatsGrid>
        </DetailSection>

        <DetailSection>
          <DetailSectionHeader>
            <div>
              <DetailTitle>Ações</DetailTitle>
              <DetailSubtitle>Baixe, compartilhe ou atualize este fechamento.</DetailSubtitle>
            </div>
          </DetailSectionHeader>

          {group.paymentMethod === 'pix' && (
            <PrimaryActionsRow className="mb-3">
              {group.pixCopyPaste && (
                <SecondaryButton
                  type="button"
                  data-testid="closure-group-copy-pix"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(group.pixCopyPaste || '');
                      setInvoiceFeedback(null);
                      setToastFeedback({ tone: 'success', message: 'Código Pix copiado.' });
                    } catch {
                      setInvoiceFeedback({
                        tone: 'error',
                        message: 'Não foi possível copiar o código Pix.',
                      });
                    }
                  }}
                >
                  Copiar código do Pix
                </SecondaryButton>
              )}
              {isFinalizedPixGroup && (
                <SecondaryButton
                  type="button"
                  data-testid="closure-group-edit-pix-info"
                  onClick={() => {
                    setPixInfo(group.pixInfo || '');
                    setEditingPixInfoGroup(group);
                  }}
                >
                  Editar informações do Pix
                </SecondaryButton>
              )}
              {group.status === 'pix_pendente' && (
                <HighlightButton
                  type="button"
                  data-testid="closure-group-mark-pix-paid"
                  onClick={() => handleMarkPixPaid(group)}
                >
                  Marcar Pix como pago
                </HighlightButton>
              )}
            </PrimaryActionsRow>
          )}

          <ActionButtonsRow>
            <HighlightButton
              type="button"
              data-testid="closure-group-download"
              style={{ background: 'rgb(227, 6, 19)', color: 'rgb(255, 255, 255)' }}
              onClick={() => downloadExistingClosureGroup(group)}
            >
              Baixar nota
            </HighlightButton>
            {group.status === 'paga' && (
              <SecondaryButton
                type="button"
                data-testid="closure-group-receipt-download"
                onClick={() => {
                  setReceiptGroup(group);
                  setReceiptRecipientName('');
                }}
              >
                Baixar recibo
              </SecondaryButton>
            )}
            {canShareOnWhatsApp && (
              <SecondaryButton
                type="button"
                data-testid="closure-group-share-whatsapp"
                onClick={() => handleShareOnWhatsApp(group)}
              >
                Enviar por WhatsApp
              </SecondaryButton>
            )}
            {canShareByEmail && (
              <SecondaryButton
                type="button"
                data-testid="closure-group-share-email"
                onClick={() => handleShareByEmail(group)}
              >
                Enviar por email
              </SecondaryButton>
            )}
            {group.invoiceNumber && !isEditingInvoice && (
              <SecondaryButton
                type="button"
                data-testid="closure-group-edit-invoice"
                onClick={() => {
                  setInvoiceNumber(group.invoiceNumber || '');
                  setIsEditingInvoice(true);
                }}
              >
                Editar NF
              </SecondaryButton>
            )}
          </ActionButtonsRow>
        </DetailSection>

        {group.paymentMethod === 'pix' && !isFinalizedPixGroup && (
          <DetailSection>
            <DetailSectionHeader>
              <div>
                <DetailTitle>Informações do Pix</DetailTitle>
                <DetailSubtitle>Use este campo para observações ou dados do comprovante.</DetailSubtitle>
              </div>
            </DetailSectionHeader>
            <InvoiceRow>
              <PixInfoInput
                value={pixInfo}
                onChange={(event) => setPixInfo(event.target.value)}
                placeholder="Informações do Pix"
                aria-label="Informações do Pix"
                data-testid="closure-group-pix-info-input"
              />
              <ActionButtonsRow>
                <SaveInvoiceButton
                  type="button"
                  data-testid="closure-group-save-pix-info"
                  onClick={handleSavePixInfo}
                >
                  Salvar informações do Pix
                </SaveInvoiceButton>
              </ActionButtonsRow>
            </InvoiceRow>
          </DetailSection>
        )}

        {group.paymentMethod !== 'pix' && (group.status === 'nota_fiscal_pendente' || isEditingInvoice) && (
          <DetailSection>
            <DetailSectionHeader>
              <div>
                <DetailTitle>Nota fiscal</DetailTitle>
                <DetailSubtitle>Informe ou atualize o número da nota fiscal.</DetailSubtitle>
              </div>
            </DetailSectionHeader>
            <InvoiceRow>
              <InvoiceInput
                value={invoiceNumber}
                onChange={(event) => setInvoiceNumber(event.target.value)}
                placeholder="Número da nota fiscal"
                data-testid="closure-group-invoice-input"
              />
              <ActionButtonsRow>
                <SaveInvoiceButton
                  type="button"
                  data-testid="closure-group-save-invoice"
                  onClick={handleSaveInvoice}
                >
                  {isEditingInvoice ? 'Salvar alteração' : 'Salvar NF'}
                </SaveInvoiceButton>
                {isEditingInvoice && (
                  <SecondaryButton
                    type="button"
                    onClick={() => {
                      setInvoiceNumber(group.invoiceNumber || '');
                      setIsEditingInvoice(false);
                    }}
                  >
                    Cancelar
                  </SecondaryButton>
                )}
              </ActionButtonsRow>
            </InvoiceRow>
          </DetailSection>
        )}

        {selectedPendingReturnIds.length > 0 && (
          <ActionButtonsRow className="mb-3 justify-end">
            <SecondaryButton
              type="button"
              onClick={() => {
                const selectedCacambas = (group.cacambaIds || []).filter((cacamba) =>
                  selectedPendingReturnIds.includes(cacamba._id),
                );
                if (selectedCacambas.length) setPendingReturn({ group, cacambas: selectedCacambas });
              }}
            >
              Voltar selecionadas para pendente ({selectedPendingReturnIds.length})
            </SecondaryButton>
          </ActionButtonsRow>
        )}

        <DetailSection>
          <CacambasSectionHeader>
            <div>
              <DetailTitle>Caçambas do fechamento</DetailTitle>
              <DetailSubtitle>{group.cacambaIds?.length || 0} caçamba(s) neste grupo.</DetailSubtitle>
            </div>
          </CacambasSectionHeader>
          <CacambaList
            cacambas={group.cacambaIds || []}
            onImageClick={setModalImage}
            showTitle={false}
            onEdit={(cacamba) => setEditingCacamba({ cacamba, orderType: cacamba.tipo })}
            editLabel="Editar caçamba"
            adminMetaActions
            canEditPrice
            onEditPrice={(cacamba) => setCacambaMetaModal({ mode: 'price', cacamba })}
            onReturnToPending={(cacamba) => setPendingReturn({ group, cacambas: [cacamba] })}
            returnToPendingSelectable
            selectedReturnToPendingIds={selectedPendingReturnIds}
            onToggleReturnToPending={togglePendingReturnSelection}
            showDeliveryDateForRetirada
          />
        </DetailSection>
      </>
    );
  };

  const handleOverlayMouseDown = (event: React.MouseEvent<HTMLDivElement>) => {
    shouldCloseOnMouseUpRef.current = event.target === event.currentTarget;
  };

  const handleOverlayMouseUp = (event: React.MouseEvent<HTMLDivElement>) => {
    if (shouldCloseOnMouseUpRef.current && event.target === event.currentTarget) {
      onClose();
    }
    shouldCloseOnMouseUpRef.current = false;
  };

  const isClosureSelectionView =
    closureMode && !isGeneratedNotesView && !isMetadataPendingView && step === 'select';
  const isClosureActionDisabled =
    orders.length === 0 || isSubmittingPayment || selectedCacambaIds.length === 0;
  const closureActionLabel =
    selectedCacambaIds.length > 0 ? 'Gerar fechamento' : 'Selecione caçambas';

  return (
    <ModalOverlay onMouseDown={handleOverlayMouseDown} onMouseUp={handleOverlayMouseUp}>
      <ToastPopup
        message={toastFeedback?.message}
        tone={toastFeedback?.tone}
        onClose={() => setToastFeedback(null)}
      />
      {modalImage && <ImageModal url={modalImage} onClose={() => setModalImage(null)} />}

      <ModalContent
        data-testid="client-orders-modal"
        onMouseDown={() => {
          shouldCloseOnMouseUpRef.current = false;
        }}
        onMouseUp={(event) => event.stopPropagation()}
      >
        <ClientOrdersModalHeader clientName={client.clientName} onClose={onClose} />

        <ModalBody>
          {isHistoryMode && (
            <HistoryControls>
              <HistoryTypeTabs aria-label="Tipo de pedido">
                {historyTypeOptions.map((option) => (
                  <HistoryTypeButton
                    key={option.value}
                    type="button"
                    $active={historyType === option.value}
                    onClick={() => setHistoryType(option.value)}
                  >
                    {option.label}
                  </HistoryTypeButton>
                ))}
              </HistoryTypeTabs>

              <HistoryFilterGrid>
                <HistoryField>
                  Início
                  <HistoryInput
                    type="date"
                    value={historyStartDate}
                    onChange={(event) => setHistoryStartDate(event.target.value)}
                  />
                </HistoryField>
                <HistoryField>
                  Fim
                  <HistoryInput
                    type="date"
                    value={historyEndDate}
                    onChange={(event) => setHistoryEndDate(event.target.value)}
                  />
                </HistoryField>
                <HistoryField>
                  Status
                  <HistorySelect
                    value={historyStatus}
                    onChange={(event) =>
                      setHistoryStatus(event.target.value as ClientOrdersHistoryStatus)
                    }
                  >
                    <option value="all">Todos</option>
                    <option value="pendente">Pendente</option>
                    <option value="em_andamento">Em andamento</option>
                    <option value="concluido">Concluído</option>
                  </HistorySelect>
                </HistoryField>
                <HistoryField>
                  Local
                  <HistorySelect
                    value={historyLocal}
                    onChange={(event) =>
                      setHistoryLocal(event.target.value as ClientOrdersHistoryLocal)
                    }
                  >
                    <option value="all">Todos</option>
                    <option value="via_publica">Via pública</option>
                    <option value="canteiro_obra">Canteiro de obra</option>
                  </HistorySelect>
                </HistoryField>
                <HistoryField>
                  Busca
                  <HistoryInput
                    type="search"
                    value={historySearch}
                    onChange={(event) => setHistorySearch(event.target.value)}
                    placeholder="Pedido ou caçamba"
                  />
                </HistoryField>
                <ClearFiltersButton
                  type="button"
                  onClick={handleClearHistoryFilters}
                  disabled={!hasHistoryFilters}
                >
                  Limpar filtros
                </ClearFiltersButton>
              </HistoryFilterGrid>
            </HistoryControls>
          )}

          {isClosureSelectionView ? (
            <ClosureWorkspace>
              <ClosureMain>
                <ClosureMainHeader>
                  <Stepper data-testid="closure-stepper">
                    {stepItems.map((item, index) => (
                      <StepItem key={item.key} $active={step === item.key} $done={index < stepIndex}>
                        <StepLabel>{item.label}</StepLabel>
                        <StepTitle>{item.title}</StepTitle>
                      </StepItem>
                    ))}
                  </Stepper>
                </ClosureMainHeader>

                {invoiceFeedback && (
                  <InlineFeedback $tone={invoiceFeedback.tone} className="mx-4 mt-3">
                    {invoiceFeedback.message}
                  </InlineFeedback>
                )}

                <ClientOrdersList
                  orders={orders}
                  closureMode
                  selectedCacambaIds={selectedCacambaIds}
                  onToggleSelect={toggleSelectCacamba}
                  onImageClick={setModalImage}
                  onEditPrice={(cacamba) => setCacambaMetaModal({ mode: 'price', cacamba })}
                  onEditContentType={(cacamba) =>
                    setCacambaMetaModal({ mode: 'contentType', cacamba })
                  }
                  onEditCacamba={setEditingCacamba}
                  compact
                />
              </ClosureMain>

              <ClosureAside>
                <PanelTitle>Resumo</PanelTitle>
                <ClientOrdersSummary
                  clientTotal={selectedTotal}
                  totalOrders={orders.length}
                  totalCacambas={orders.reduce((sum, order) => sum + (order.cacambas?.length || 0), 0)}
                  closureMode
                  selectedCount={selectedCacambaIds.length}
                  totalLabel="Total do fechamento"
                  stacked
                />

                <PaymentPanel>
                  <PanelTitle>Pagamento</PanelTitle>
                  <PaymentMethodRow aria-label="Forma de pagamento">
                    <PaymentMethodButton
                      type="button"
                      $active={paymentMethod === 'invoice'}
                      onClick={() => setPaymentMethod('invoice')}
                    >
                      Nota fiscal
                    </PaymentMethodButton>
                    <PaymentMethodButton
                      type="button"
                      $active={paymentMethod === 'pix'}
                      onClick={() => setPaymentMethod('pix')}
                    >
                      Pix
                    </PaymentMethodButton>
                  </PaymentMethodRow>
                  <ClientOrdersFooter
                    onDownload={handleGenerateClosure}
                    disabled={isClosureActionDisabled}
                    isSubmittingPayment={isSubmittingPayment}
                    closureMode
                    actionLabel={closureActionLabel}
                    className="pt-1"
                  />
                </PaymentPanel>
              </ClosureAside>
            </ClosureWorkspace>
          ) : (
            <>
              {closureMode && !isGeneratedNotesView && !isMetadataPendingView && (
                <Stepper className="mx-5 mt-4" data-testid="closure-stepper">
                  {stepItems.map((item, index) => (
                    <StepItem key={item.key} $active={step === item.key} $done={index < stepIndex}>
                      <StepLabel>{item.label}</StepLabel>
                      <StepTitle>{item.title}</StepTitle>
                    </StepItem>
                  ))}
                </Stepper>
              )}

              {!isMetadataPendingView && (
                <ClientOrdersSummary
                  className="mx-5 mt-4"
                  clientTotal={
                    isGeneratedNotesView
                      ? clientTotal
                      : step === 'select'
                        ? clientTotal
                        : getGroupTotal(displayedGroup)
                  }
                  totalOrders={
                    isGeneratedNotesView
                      ? closureGroups.length
                      : step === 'select'
                        ? orders.length
                        : displayedGroup
                          ? 1
                          : 0
                  }
                  totalCacambas={
                    isGeneratedNotesView
                      ? closureGroups.reduce((sum, group) => sum + (group.cacambaIds?.length || 0), 0)
                      : step === 'select'
                      ? orders.reduce((sum, order) => sum + (order.cacambas?.length || 0), 0)
                      : displayedGroup?.cacambaIds?.length || 0
                  }
                  closureMode={closureMode && !isGeneratedNotesView}
                  selectedCount={
                    isGeneratedNotesView
                      ? displayedGroup?.cacambaIds?.length || 0
                      : step === 'select'
                      ? selectedCacambaIds.length
                      : displayedGroup?.cacambaIds?.length || 0
                  }
                  compactOnlyTotal={isGeneratedNotesView || step !== 'select'}
                  totalLabel={closureMode ? 'Total do fechamento' : undefined}
                />
              )}

              {invoiceFeedback && (
                <InlineFeedback $tone={invoiceFeedback.tone} className="mt-4">
                  {invoiceFeedback.message}
                </InlineFeedback>
              )}

              <StageBody>
                {isHistoryMode ? (
                  <ClientOrdersList
                    orders={orders}
                    closureMode={false}
                    selectedCacambaIds={[]}
                    onToggleSelect={() => undefined}
                    onImageClick={setModalImage}
                    onEditPrice={() => undefined}
                    onEditContentType={() => undefined}
                  />
                ) : closureMode && !isGeneratedNotesView && step === 'select' ? (
                  <ClientOrdersList
                    orders={orders}
                    closureMode
                    emptyMessage={
                      isMetadataPendingView
                        ? 'Nenhuma caçamba com informações pendentes encontrada para este cliente.'
                        : undefined
                    }
                    selectedCacambaIds={selectedCacambaIds}
                    onToggleSelect={toggleSelectCacamba}
                    onImageClick={setModalImage}
                    onEditPrice={(cacamba) => setCacambaMetaModal({ mode: 'price', cacamba })}
                    onEditContentType={(cacamba) =>
                      setCacambaMetaModal({ mode: 'contentType', cacamba })
                    }
                    onEditCacamba={setEditingCacamba}
                  />
                ) : step === 'paid' || showHistory ? (
                  <GroupsLayout>
                    <GroupList data-testid="closure-groups-list">
                      {closureGroups.map((group, index) => (
                        <GroupItem
                          key={group._id}
                          type="button"
                          $active={selectedGroupId === group._id}
                          onClick={() => {
                            setSelectedGroupId(group._id);
                            setIsEditingInvoice(false);
                            setInvoiceNumber(group.invoiceNumber || '');
                            setPixInfo(group.pixInfo || '');
                          }}
                          data-testid={`closure-group-item-${group._id}`}
                        >
                          <GroupItemHeader>
                            <GroupItemTitle>
                              Grupo #{getGroupDisplayNumber(group, index, closureGroups.length)}
                            </GroupItemTitle>
                            <GroupItemDate>
                              {formatGroupReferenceDate(group.status, group.createdAt, group.updatedAt)}
                            </GroupItemDate>
                          </GroupItemHeader>
                          <GroupItemPreview>
                            {group.paymentMethod === 'pix'
                              ? `Pix: ${formatPixInfoPreview(group.pixInfo)}`
                              : `NF: ${group.invoiceNumber || '-'}`}
                          </GroupItemPreview>
                          <GroupItemMeta>
                            <GroupItemChip>{formatCurrency(group.totalAmount ?? getGroupTotal(group))}</GroupItemChip>
                            <GroupItemChip>{group.status.replace(/_/g, ' ')}</GroupItemChip>
                          </GroupItemMeta>
                        </GroupItem>
                      ))}
                    </GroupList>
                    <GroupDetail>{renderGroupDetails(displayedGroup)}</GroupDetail>
                  </GroupsLayout>
                ) : (
                  <GroupsLayout style={{ gridTemplateColumns: '1fr' }}>
                    <GroupDetail>{renderGroupDetails(displayedGroup)}</GroupDetail>
                  </GroupsLayout>
                )}
              </StageBody>
            </>
          )}
        </ModalBody>

        {cacambaMetaModal && (
          <CacambaMetaModal
            mode={cacambaMetaModal.mode}
            cacamba={cacambaMetaModal.cacamba}
            onClose={() => setCacambaMetaModal(null)}
            onSave={async (updates) => {
              await handleUpdateCacambaMeta(cacambaMetaModal.cacamba._id, updates);
            }}
          />
        )}

        <React.Suspense fallback={null}>
          {editingCacamba && (
            <EditCacambaModal
              cacamba={editingCacamba.cacamba}
              orderType={editingCacamba.orderType}
              onClose={() => setEditingCacamba(null)}
              onUpdate={(updates) => handleUpdateCacambaFull(editingCacamba.cacamba._id, updates)}
            />
          )}
        </React.Suspense>

        {receiptGroup && (
          <ReceiptOverlay
            data-testid="closure-receipt-modal"
            onMouseDown={(event) => event.stopPropagation()}
            onMouseUp={(event) => event.stopPropagation()}
          >
            <ReceiptDialog
              onSubmit={handleConfirmReceiptDownload}
              onClick={(event) => event.stopPropagation()}
            >
              <div>
                <h3 className="m-0 text-[1rem] font-black text-gray-900">Baixar recibo</h3>
                <p className="mb-0 mt-1 text-[0.86rem] font-semibold text-gray-600">
                  Informe o nome completo de quem vai receber o recibo.
                </p>
              </div>
              <label className="grid gap-2 text-[0.72rem] font-black uppercase text-gray-600">
                Nome completo
                <div className="relative">
                  <ReceiptInput
                    autoFocus
                    value={receiptRecipientName}
                    onChange={(event) => setReceiptRecipientName(event.target.value)}
                    onFocus={() => setIsReceiptNameFocused(true)}
                    onBlur={() => window.setTimeout(() => setIsReceiptNameFocused(false), 150)}
                    placeholder="Digite o nome completo..."
                    data-testid="closure-receipt-recipient-input"
                    autoComplete="off"
                  />
                  {isReceiptNameFocused && filteredReceiptNameOptions.length > 0 && (
                    <div className="absolute left-0 right-0 top-full z-[1300] mt-1 max-h-52 overflow-y-auto rounded-md border border-gray-200 bg-white p-1 shadow-lg">
                      {filteredReceiptNameOptions.map((option) => (
                        <button
                          key={option.value}
                          type="button"
                          className="block w-full cursor-pointer rounded px-3 py-2 text-left text-[0.84rem] font-semibold text-gray-700 hover:bg-brand-soft hover:text-brand"
                          onMouseDown={(event) => event.preventDefault()}
                          onClick={() => setReceiptRecipientName(option.value)}
                        >
                          {option.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </label>
              <ActionButtonsRow className="justify-end">
                <SecondaryButton
                  type="button"
                  onClick={() => {
                    if (isDownloadingReceipt) return;
                    setReceiptGroup(null);
                    setReceiptRecipientName('');
                  }}
                >
                  Cancelar
                </SecondaryButton>
                <HighlightButton
                  type="submit"
                  data-testid="closure-receipt-confirm"
                  disabled={!receiptRecipientName.trim() || isDownloadingReceipt}
                  className="disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isDownloadingReceipt ? 'Baixando...' : 'Baixar recibo'}
                </HighlightButton>
              </ActionButtonsRow>
            </ReceiptDialog>
          </ReceiptOverlay>
        )}

        {editingPixInfoGroup && (
          <ReceiptOverlay
            data-testid="closure-group-pix-info-modal"
            onMouseDown={(event) => event.stopPropagation()}
            onMouseUp={(event) => event.stopPropagation()}
          >
            <ReceiptDialog
              onSubmit={(event) => {
                event.preventDefault();
                void handleSavePixInfo();
              }}
              onClick={(event) => event.stopPropagation()}
            >
              <div>
                <h3 className="m-0 text-[1rem] font-black text-gray-900">
                  Editar informações do Pix
                </h3>
                <p className="mb-0 mt-1 text-[0.86rem] font-semibold text-gray-600">
                  Atualize as informações internas deste Pix.
                </p>
              </div>
              <label className="grid gap-2 text-[0.72rem] font-black uppercase text-gray-600">
                Informações do Pix
                <PixInfoInput
                  autoFocus
                  value={pixInfo}
                  onChange={(event) => setPixInfo(event.target.value)}
                  placeholder="Informações do Pix"
                  aria-label="Informações do Pix"
                  data-testid="closure-group-pix-info-input"
                />
              </label>
              <ActionButtonsRow className="justify-end">
                <SecondaryButton
                  type="button"
                  onClick={() => setEditingPixInfoGroup(null)}
                >
                  Cancelar
                </SecondaryButton>
                <HighlightButton type="submit" data-testid="closure-group-save-pix-info">
                  Salvar informações do Pix
                </HighlightButton>
              </ActionButtonsRow>
            </ReceiptDialog>
          </ReceiptOverlay>
        )}

        <ActionConfirmModal
          open={Boolean(pendingReturn)}
          title="Voltar caçamba para pendente"
          description={
            pendingReturn
              ? pendingReturn.cacambas.length === 1
                ? `A caçamba #${pendingReturn.cacambas[0].numero} será removida deste grupo e voltará para pendente.`
                : `${pendingReturn.cacambas.length} caçambas serão removidas deste grupo e voltarão para pendente.`
              : ''
          }
          confirmLabel="Voltar para pendente"
          variant="warning"
          loading={isReturningCacamba}
          onConfirm={handleConfirmReturnToPending}
          onClose={() => {
            if (!isReturningCacamba) setPendingReturn(null);
          }}
        />
      </ModalContent>
    </ModalOverlay>
  );
};

export default ClientOrdersModal;
