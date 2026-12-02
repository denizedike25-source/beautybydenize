-- Beauty by Denize — rezervēt var tikai dienas, kurām laiki ielikti admin paneļa „Dienu grafikā”.
-- Nedēļas grafiks (work_hours) vairs netiek izmantots: visas nedēļas dienas atzīmētas kā slēgtas.
update public.work_hours set is_open = false;
