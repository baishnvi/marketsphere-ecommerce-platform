# Entity Relationship Diagram

```mermaid
erDiagram
  User ||--o{ Order : places
  User ||--o| Seller : owns
  User ||--o{ Cart : has
  User ||--o{ Review : writes
  Seller ||--o{ Product : sells
  Seller ||--o{ Commission : earns
  Seller ||--o{ Settlement : receives
  Category ||--o{ Product : categorizes
  Product ||--o{ ProductVariant : has
  ProductVariant ||--o{ Inventory : stocked
  ProductVariant ||--o{ CartItem : in
  ProductVariant ||--o{ OrderItem : in
  ProductVariant ||--o{ Reservation : reserved
  Warehouse ||--o{ Inventory : holds
  Warehouse ||--o{ Reservation : at
  Cart ||--o{ CartItem : contains
  Order ||--o{ OrderItem : contains
  Order ||--o{ OrderEvent : events
  Order ||--o{ Payment : paid_by
  Order ||--o{ Shipment : shipped_by
  Order ||--o{ Return : returned
  Order ||--o{ Commission : generates
  Payment ||--o{ PaymentEvent : events
  Payment ||--o{ Refund : refunded
  Return ||--o{ ReturnItem : contains
  Return ||--o{ Refund : refunded
  Discount ||--o{ DiscountUsage : used
```