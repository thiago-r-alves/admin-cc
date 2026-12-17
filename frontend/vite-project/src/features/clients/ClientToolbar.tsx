import {
  AddButton,
  PdfButton,
  SearchIcon,
  SearchInput,
  SearchWrap,
  Toolbar,
  ToolbarActions,
} from './client.styles';

type ClientToolbarProps = {
  search: string;
  onSearchChange: (value: string) => void;
  onAddClient: () => void;
  onGenerateCnpjPdf: () => void;
  generatingCnpjPdf: boolean;
};

export const ClientToolbar = ({ search, onSearchChange, onAddClient, onGenerateCnpjPdf, generatingCnpjPdf }: ClientToolbarProps) => (
  <Toolbar>
    <SearchWrap>
      <SearchIcon aria-hidden="true">
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none">
          <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="2" />
          <path d="M20 20l-3.5-3.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      </SearchIcon>
      <SearchInput
        data-testid="clients-search-input"
        type="text"
        value={search}
        onChange={(event) => onSearchChange(event.target.value)}
        placeholder="Buscar cliente por nome, CNPJ/CPF, e-mail, RG/IE, endereço, bairro, cidade, CEP..."
      />
    </SearchWrap>

    <ToolbarActions>
      <PdfButton
        type="button"
        data-testid="clients-generate-cnpj-pdf"
        onClick={onGenerateCnpjPdf}
        disabled={generatingCnpjPdf}
      >
        {generatingCnpjPdf ? 'Gerando PDF...' : 'Gerar PDF clientes CNPJ'}
      </PdfButton>
      <AddButton type="button" data-testid="clients-add-button" onClick={onAddClient}>
        + Adicionar Cliente
      </AddButton>
    </ToolbarActions>
  </Toolbar>
);
