import stripe from "../../lib/stripe";
import { DateTime } from "luxon";

export default async function handler(req, res) {
  console.log("🟢 2-Class Subscription API called:", req.method);

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const {
      name,
      email,
      phone,
      paymentMethodId,
      address,
      selectedTrack,
      firstMonthAmount,
      couponCode,
      learningFormat,
      vacationDays = [],
    } = req.body;

    if (!email || !selectedTrack || !paymentMethodId || !learningFormat) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    // --------------------------------------------------
    // STRIPE PRICE ID (NEW)
    // --------------------------------------------------
    const STRIPE_PRICE_ID = learningFormat === "Online"
      ? process.env.STRIPE_PRICE_ID_ONLINE
      : process.env.STRIPE_PRICE_ID_IN_STUDIO;

    if (!STRIPE_PRICE_ID) {
      throw new Error("Missing Stripe price ID for selected learning format");
    }

    // --------------------------------------------------
    // COUPON
    // --------------------------------------------------
    const STRIPE_COUPON_ID = process.env.STRIPE_COUPON_ID;
    const VALID_FRONTEND_CODE = process.env.VALID_COUPON_CODE;

    const normalizedCoupon = (couponCode || "").trim().toUpperCase();
    const normalizedValid = (VALID_FRONTEND_CODE || "").trim().toUpperCase();

    const couponToApply =
      normalizedCoupon === normalizedValid ? STRIPE_COUPON_ID : undefined;

    // --------------------------------------------------
    // CUSTOMER
    // --------------------------------------------------
    let customer;

    const existingCustomers = await stripe.customers.list({
      email,
      limit: 1,
    });

    if (existingCustomers.data.length > 0) {
      customer = existingCustomers.data[0];

      await stripe.customers.update(customer.id, {
        name,
        phone,
        address: {
          line1: address?.line1 || "",
          line2: address?.line2 || "",
          city: address?.city || "",
          state: address?.state || "",
          postal_code: address?.postal_code || "",
          country: address?.country || "",
        },
      });
    } else {
      customer = await stripe.customers.create({
        name,
        email,
        phone,
        address,
      });
    }

    // --------------------------------------------------
    // PAYMENT METHOD
    // --------------------------------------------------
    const paymentMethod = await stripe.paymentMethods.retrieve(paymentMethodId);

    const existingPMs = await stripe.paymentMethods.list({
      customer: customer.id,
      type: "card",
    });

    const existingCard = existingPMs.data.find(
      (pm) => pm.card?.fingerprint === paymentMethod.card?.fingerprint
    );

    let finalPaymentMethodId;

    if (existingCard) {
      finalPaymentMethodId = existingCard.id;
    } else {
      if (
        paymentMethod.customer &&
        paymentMethod.customer !== customer.id
      ) {
        await stripe.paymentMethods.detach(paymentMethodId);
      }

      await stripe.paymentMethods.attach(paymentMethodId, {
        customer: customer.id,
      });

      finalPaymentMethodId = paymentMethodId;
    }

    await stripe.customers.update(customer.id, {
      invoice_settings: {
        default_payment_method: finalPaymentMethodId,
      },
    });

    // --------------------------------------------------
    // VACATIONS
    // --------------------------------------------------
    const vacationDateTimes = Array.isArray(vacationDays)
      ? vacationDays
          .map((d) => DateTime.fromISO(d, { zone: "America/Chicago" }))
          .filter((d) => d.isValid)
      : [];

    const nowCT = DateTime.now().setZone("America/Chicago");

    const getRemainingClasses = (weekday, cutoffHour, cutoffMinute) => {
      let count = 0;
      let d = nowCT.startOf("day");

      if (
        nowCT.hour > cutoffHour ||
        (nowCT.hour === cutoffHour && nowCT.minute >= cutoffMinute)
      ) {
        d = d.plus({ days: 1 });
      }

      const daysUntilNext = (weekday + 7 - d.weekday) % 7;
      d = d.plus({ days: daysUntilNext });

      while (d.month === nowCT.month) {
        const isVacation = vacationDateTimes.some((v) =>
          v.hasSame(d, "day")
        );

        if (!isVacation) count++;

        d = d.plus({ days: 7 });
      }

      return count;
    };

    const weekdayNumber = selectedTrack === "Tuesday" ? 2 : 6;
    const cutoffHour = selectedTrack === "Tuesday" ? 20 : 12;

    const countedClasses = Math.min(
      getRemainingClasses(weekdayNumber, cutoffHour, 0),
      2
    );

    const basePrice = 22.5;

    const computedFirstMonthAmount = countedClasses * basePrice;

    const finalFirstMonthAmount =
      firstMonthAmount ?? computedFirstMonthAmount ?? 0;

    const formatLabel =
      learningFormat === "Online" ? "Online" : "In-Studio";

    const baseMembership =
      `2 Group Classes / Monthly Membership (Auto-Pay) / ${formatLabel}`;

    const classWord = countedClasses === 1 ? "Class" : "Classes";

    const membershipName =
      countedClasses > 0
        ? `${baseMembership} / First Month / ${countedClasses} Group ${classWord} Purchased`
        : `${baseMembership} / First Month / 0 Group Classes Purchased`;

    // --------------------------------------------------
    // BILLING
    // --------------------------------------------------
    const billingCycleAnchor = Math.floor(
      nowCT.plus({ months: 1 }).startOf("month").set({ hour: 6 }).toSeconds()
    );

    let subscription = null;
    let paymentIntent = null;

    const futureMembershipMetadata = {
      membership_name: baseMembership,
      mode: "subscription",
      payment_type: "recurring",
      coupon_entered: normalizedCoupon || "none",
      stripe_coupon_id: couponToApply || "none",
      learning_format: learningFormat,
    };

    const firstInvoiceMetadata = {
      membership_name: membershipName,
      mode: "subscription",
      payment_type:
        finalFirstMonthAmount > 0 ? "firstmonth" : "zerofirstmonth",
      firstMonthAmount: finalFirstMonthAmount,
      firstMonthClasses: countedClasses,
      coupon_entered: normalizedCoupon || "none",
      stripe_coupon_id: couponToApply || "none",
      learning_format: learningFormat,
    };

    // --------------------------------------------------
    // ZERO FIRST MONTH
    // --------------------------------------------------
    if (finalFirstMonthAmount <= 0) {
      subscription = await stripe.subscriptions.create({
        customer: customer.id,
        items: [{ price: STRIPE_PRICE_ID }],
        trial_end: billingCycleAnchor,
        collection_method: "charge_automatically",
        coupon: couponToApply,
        metadata: futureMembershipMetadata,
      });

      await stripe.subscriptions.update(subscription.id, {
        metadata: {
          ...futureMembershipMetadata,
          subscription_id: subscription.id,
        },
      });
    } else {
      subscription = await stripe.subscriptions.create({
        customer: customer.id,
        items: [{ price: STRIPE_PRICE_ID }],
        billing_cycle_anchor: billingCycleAnchor,
        proration_behavior: "none",
        collection_method: "charge_automatically",
        coupon: couponToApply,
        metadata: futureMembershipMetadata,
      });

      paymentIntent = await stripe.paymentIntents.create({
        amount: Math.round(finalFirstMonthAmount * 100),
        currency: "usd",
        customer: customer.id,
        payment_method: finalPaymentMethodId,
        confirm: true,
        description: membershipName,
        setup_future_usage: "off_session",
        automatic_payment_methods: {
          enabled: true,
          allow_redirects: "never",
        },
        metadata: firstInvoiceMetadata,
      });

      await stripe.subscriptions.update(subscription.id, {
        metadata: {
          ...futureMembershipMetadata,
          subscription_id: subscription.id,
        },
      });
    }

    return res.status(200).json({
      success: true,
      subscriptionId: subscription.id,
      paymentIntentId: paymentIntent?.id || null,
      firstMonthAmount: finalFirstMonthAmount.toFixed(2),
      firstMonthClasses: countedClasses,
      membershipName,
      customerId: customer.id,
    });
  } catch (err) {
    console.error("🔥 2-Class Subscription handler failed:", err);
    return res.status(500).json({ error: err.message });
  }
}