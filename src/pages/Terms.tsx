import { Link } from 'react-router-dom'
import Breadcrumbs from '../components/Breadcrumbs'
import ContactCard from '../components/ContactCard'
import { siteConfig } from '../config/site'

export default function Terms() {
  return (
    <div className="container page">
      <Breadcrumbs items={[{ label: 'Умови покупки' }]} />
      <h1 className="catalog__title">Умови покупки</h1>

      <section className="panel page__section">
        <h2>1. Загальні положення</h2>
        <p>
          Цей сайт належить магазину «МОРЕ &amp; СМАК». Оформлюючи замовлення, ви погоджуєтесь з цими умовами та з{' '}
          <Link to="/privacy">політикою конфіденційності</Link>.
        </p>
      </section>

      <section className="panel page__section">
        <h2>2. Як зробити замовлення</h2>
        <p>
          Додайте товари в кошик, на сторінці оформлення вкажіть ім’я, телефон і спосіб отримання. Після цього ми зв’яжемося з вами за
          вказаним номером, щоб підтвердити замовлення. Замовити можна і без реєстрації; у кабінеті зберігається історія замовлень,
          зроблених після входу.
        </p>
      </section>

      <section className="panel page__section">
        <h2>3. Ціни та наявність</h2>
        <p>
          Ціни вказані в гривнях за одиницю, зазначену біля товару (кг, шт тощо). Товар зі статусом «Немає в наявності» замовити не можна.
          Підсумкова сума замовлення розраховується за цінами на сайті на момент оформлення.
        </p>
      </section>

      <section className="panel page__section">
        <h2>4. Отримання замовлення</h2>
        <ul className="page__list">
          <li>
            <strong>Самовивіз</strong> за адресою {siteConfig.address}: вівторок 15:00–18:00, п’ятниця 13:00–18:00. Якщо цей час
            незручний, зателефонуйте, і ми домовимось про інший.
          </li>
          <li>
            <strong>Доставка Новою поштою</strong> по всій Україні: у відділення або поштомат, які ви обираєте під час оформлення.
          </li>
        </ul>
      </section>

      <section className="panel page__section">
        <h2>5. Оплата</h2>
        <ul className="page__list">
          <li>самовивіз: готівкою або карткою при отриманні;</li>
          <li>доставка Новою поштою: накладений платіж (оплата у відділенні);</li>
          <li>переказ на картку: реквізити надішле менеджер після підтвердження замовлення.</li>
        </ul>
      </section>

      <section className="page__section">
        <h2>6. Питання та зворотний зв’язок</h2>
        <p>З будь-яких питань щодо замовлення чи якості товару зверніться до нас:</p>
        <ContactCard />
      </section>
    </div>
  )
}
