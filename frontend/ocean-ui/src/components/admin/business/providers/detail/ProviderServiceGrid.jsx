import ProviderServiceCard from "./ProviderServiceCard";

export default function ProviderServiceGrid({ services, providerId, onPressService }) {
    return <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{services.map((service) => <ProviderServiceCard key={service.serviceId} service={service} providerId={providerId} onPress={() => onPressService?.(service)} />)}</div>;
}
