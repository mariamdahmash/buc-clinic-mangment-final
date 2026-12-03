import ServiceGroupsPanel from "./ServiceGroupsPanel";

// The Services page is the service groups: a group (e.g. "خدمات عيادات النساء") holds services with name + price.
export default function ServicesPage() {
  return (
    <div className="clinic-resource-page">
      <section className="clinic-resource-hero clinic-resource-hero--services">
        <div className="clinic-resource-hero__copy">
          <span>إدارة العيادة</span>
          <h2>الخدمات</h2>
          <p>أنشئي مجموعة خدمات وأضيفي لها الخدمات بأسعارها. تظهر في الصفحة العامة.</p>
        </div>
      </section>
      <ServiceGroupsPanel />
    </div>
  );
}
