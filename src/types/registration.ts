/**
 * Exam-registration payment types, mirroring the Go backend's
 * `dto.CreateRegistrationRequest` / `dto.RegistrationResponse`.
 *
 * Flow: the student sends the event's `registration_fee` to its
 * bKash/Nagad number, then submits the wallet transaction id here. An
 * admin checks it against their payment statement and approves or rejects.
 */

export type PaymentMethod = "bkash" | "nagad";

/** Scholarship events (e.g. EGA) also accept Rocket (when the event lists a
 * Rocket number) and cash paid to the organiser. */
export type ScholarshipPaymentMethod = PaymentMethod | "rocket" | "offline";

export type Gender = "male" | "female";

export type RegistrationStatus = "pending" | "approved" | "rejected";

/** Body of `GET /api/client/events/{eventId}/my-registration-status`: the
 * caller's registration sub-state for that event, "none" when no
 * registration row exists yet. */
export type MyRegistrationStatus = RegistrationStatus | "none";

/** Body of `POST /api/user/registrations`. */
export interface CreateRegistrationRequest {
  event_id: string;
  payment_method: PaymentMethod;
  sender_number: string;
  transaction_id: string;
}

/** Body of `POST /api/user/registrations` for a scholarship event. The
 * roll number comes back in the response — it is issued at submit time. */
export interface CreateScholarshipRegistrationRequest {
  event_id: string;
  payment_method: ScholarshipPaymentMethod;
  /** Required for bkash/nagad, must be empty for offline. */
  sender_number?: string;
  transaction_id?: string;
  applicant_name: string;
  gender: Gender;
  school_name: string;
  guardian_name: string;
  guardian_mobile: string;
  /** URL returned by `uploadUserFile` (an image of the student's signature). */
  signature_url: string;
  /** URL returned by `uploadUserFile` (birth registration certificate, PDF or image). */
  birth_certificate_url: string;
  /** URL returned by `uploadUserFile` (examinee's photo, JPG/PNG; printed on the admit card). */
  photo_url: string;
  offline_note?: string;
}

/** One row of `GET /api/user/registrations`, and the body returned by a
 * successful submission. */
export interface Registration {
  id: string;
  event_id: string;
  event_title?: string;
  payment_method: ScholarshipPaymentMethod;
  /** Empty for offline payments. */
  sender_number: string;
  transaction_id: string;
  status: RegistrationStatus;
  created_at: string;
  reviewed_at?: string | null;
  /** URL of the issued admit card (PDF). Present once an admin has issued
   * it for an approved registration; `null`/absent until then. */
  admit_card_url?: string | null;
  /** Scholarship registrations only. */
  roll_number?: string;
  applicant_name?: string;
  gender?: Gender;
  school_name?: string;
  guardian_name?: string;
  guardian_mobile?: string;
  signature_url?: string;
  birth_certificate_url?: string;
  photo_url?: string;
  offline_note?: string;
}

/** The active event plus its per-event payment details, from
 * `GET /api/client/events`. */
export interface RegistrationEvent {
  id: string;
  title: string;
  event_date: string;
  /** Each wallet field may list several numbers ("a, b"), in the order to
   * use them — the next one is for when the first hits its Send Money limit. */
  bkash_number: string;
  nagad_number: string;
  rocket_number?: string;
  /** Whole Bangladeshi Taka; 0 means the fee is not set yet. */
  registration_fee: number;
  /** "scholarship" for third-party exams like EGA (fuller form, roll at submit). */
  registration_kind?: "standard" | "scholarship";
  allow_offline_payment?: boolean;
  is_active?: boolean;
  is_registered?: boolean;
  /** When true, `event_date` is a placeholder — show `event_date_text`. */
  date_tbd?: boolean;
  event_date_text?: string;
  exam_time_text?: string;
  venue?: string;
}
