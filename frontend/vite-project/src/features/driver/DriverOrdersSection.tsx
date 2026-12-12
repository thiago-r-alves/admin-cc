import type { ICacamba, IOrder, OrderType } from '../../interfaces';
import CacambaList from '../../components/CacambaList';
import { apiUrl } from '../../services/api';
import { driverOrderTypeLabels } from './driver.constants';
import {
  ActionRow,
  CacambaButton,
  CacambaHeader,
  CacambaSection,
  ClientName,
  EmptyState,
  InfoBlock,
  InfoGrid,
  InfoLabel,
  InfoValue,
  OrderCard,
  OrderCardBody,
  OrderCardHeader,
  OrderIdentifier,
  OrderNumber,
  OrdersGrid,
  OrdersSection,
  OrdersSectionTitle,
  OrderTypeBadge,
} from './driver.styles';

type DriverOrdersSectionProps = {
  orders: IOrder[];
  onOpenRoute: (address: string, number: string, neighborhood: string, city?: string, cep?: string) => void;
  onCompleteOrder: (orderId: string) => void;
  onAddCacamba: (orderId: string, orderType: OrderType) => void;
  onOpenImage: (url: string) => void;
  onEditCacamba: (cacamba: ICacamba, orderType: OrderType) => void;
  onDeleteCacamba: (cacambaId: string) => void;
};

export const DriverOrdersSection = ({
  orders,
  onOpenRoute,
  onCompleteOrder,
  onAddCacamba,
  onOpenImage,
  onEditCacamba,
  onDeleteCacamba,
}: DriverOrdersSectionProps) => (
  <OrdersSection>
    <OrdersSectionTitle>Pedidos Ativos</OrdersSectionTitle>
    <OrdersGrid>
      {orders.length === 0 && (
        <EmptyState>Nenhum pedido ativo para o motorista no momento.</EmptyState>
      )}

      {orders.map((order) => {
        const canConclude = (order.cacambas?.length ?? 0) >= 1;
        const canManage = order.status !== 'cancelado';
        const cacambaCount = order.cacambas?.length ?? 0;
        const fullAddress = `${order.address}, ${order.addressNumber} - ${order.neighborhood} - ${order.city || ''} - CEP ${order.cep || ''}`;
        const reference = order.reference?.trim();
        const observation = order.observation?.trim();
        const observationMedia = order.observationMedia || [];
        const actionLabel = order.type === 'entrega' ? 'Registrar entrega' : 'Registrar retirada';

        return (
          <OrderCard key={order._id}>
            <OrderCardHeader>
              <OrderIdentifier>
                <OrderNumber>{order.orderNumber ? `#${order.orderNumber}` : 'Pedido'}</OrderNumber>
              </OrderIdentifier>
              <OrderTypeBadge>{driverOrderTypeLabels[order.type] ?? order.type}</OrderTypeBadge>
            </OrderCardHeader>

            <OrderCardBody>
              <ClientName>{order.clientName}</ClientName>

              <InfoGrid>
                <InfoBlock $span={2}>
                  <InfoLabel>Endereço da obra</InfoLabel>
                  <InfoValue>{fullAddress}</InfoValue>
                  {reference && (
                    <div className="mt-3">
                      <InfoLabel>Referência</InfoLabel>
                      <InfoValue className="whitespace-pre-wrap">{reference}</InfoValue>
                    </div>
                  )}
                </InfoBlock>
                <InfoBlock>
                  <InfoLabel>Contato</InfoLabel>
                  <InfoValue><strong>{order.contactName}</strong><br />{order.contactNumber}</InfoValue>
                </InfoBlock>
              </InfoGrid>

              {(observation || observationMedia.length > 0) && (
                <CacambaSection className="mt-4 rounded-ui-md border border-amber-200 bg-amber-50/60 p-4">
                  <h3 className="m-0 mb-2 text-sm font-black uppercase text-gray-800">Observação do pedido</h3>
                  {observation && <p className="m-0 whitespace-pre-wrap break-words text-sm leading-6 text-gray-700">{observation}</p>}
                  {observationMedia.length > 0 && (
                    <div className="mt-3 grid grid-cols-2 gap-3 max-[560px]:grid-cols-1">
                      {observationMedia.map((media, index) => {
                        const mediaUrl = media.url.startsWith('http') ? media.url : `${apiUrl}${media.url}`;
                        const name = media.originalName || `Anexo ${index + 1}`;
                        if (media.contentType.startsWith('video/')) {
                          return (
                            <div key={`${media.url}-${index}`} className="grid min-w-0 gap-1">
                              <video src={mediaUrl} controls preload="metadata" aria-label={name} className="max-h-64 w-full rounded-ui-md border border-gray-300 bg-black" />
                              <span className="break-all text-xs font-semibold text-gray-600">{name}</span>
                            </div>
                          );
                        }
                        if (media.contentType.startsWith('image/')) {
                          return (
                            <div key={`${media.url}-${index}`} className="grid min-w-0 gap-1">
                              <button type="button" className="w-fit max-w-full cursor-pointer border-0 bg-transparent p-0" onClick={() => onOpenImage(mediaUrl)}>
                                <img src={mediaUrl} alt={name} className="max-h-64 max-w-full rounded-ui-md border border-gray-300 object-contain" />
                              </button>
                              <span className="break-all text-xs font-semibold text-gray-600">{name}</span>
                            </div>
                          );
                        }
                        return null;
                      })}
                    </div>
                  )}
                </CacambaSection>
              )}

              <ActionRow>
                <CacambaButton
                  type="button"
                  $variant="route"
                  onClick={() => onOpenRoute(order.address, order.addressNumber, order.neighborhood, order.city, order.cep)}
                >
                  Abrir no Maps
                </CacambaButton>
              </ActionRow>

              {canManage && (
                <CacambaSection>
                  <CacambaHeader>
                    <CacambaButton type="button" $variant="primary" onClick={() => onAddCacamba(order._id, order.type)}>
                      {actionLabel}
                    </CacambaButton>
                  </CacambaHeader>
                  <CacambaList
                    cacambas={order.cacambas || []}
                    onImageClick={onOpenImage}
                    onEdit={(cacamba) => onEditCacamba(cacamba, order.type)}
                    onDelete={onDeleteCacamba}
                    responsibility={{ motorista: order.motorista, placa: order.placa }}
                    showTypeBadge={false}
                    showResponsibility={false}
                  />
                  <div className="mt-4 rounded-ui-md bg-slate-100 px-4 py-3 text-sm font-bold text-gray-700" role="status">
                    {cacambaCount === 0
                      ? `Nenhuma caçamba registrada. Registre a ${order.type} para liberar a conclusão.`
                      : `${cacambaCount} caçamba${cacambaCount > 1 ? 's' : ''} registrada${cacambaCount > 1 ? 's' : ''} • Pronto para concluir`}
                  </div>
                  {canConclude && (
                    <CacambaButton
                      type="button"
                      $variant="success"
                      className="mt-3 w-full"
                      onClick={() => onCompleteOrder(order._id)}
                    >
                      Concluir pedido
                    </CacambaButton>
                  )}
                </CacambaSection>
              )}
            </OrderCardBody>
          </OrderCard>
        );
      })}
    </OrdersGrid>
  </OrdersSection>
);
