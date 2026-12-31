%dw 2.0
/**
 * Comprehensive DataWeave 2.0 sample for syntax highlighting.
 * Header directives, the --- separator, selectors, lambdas, and literals.
 */
output application/json indent = false, skipNullOn = "everywhere"
input payload application/json
ns soap http://schemas.xmlsoap.org/soap/envelope/
import * from dw::core::Arrays
import divideBy as chunks from dw::core::Arrays
import dw::core::Strings
var greeting = "Hello $(upper(payload.firstName default 'friend'))!"
var single = 'Quote (\') and interpolation $(1 + 1)'
var backtick = `Tick (\`) and value $(payload.id default 0)`
var born = |2019-07-31T22:13:00Z|
var officeHours = |09:30:00|
var tenure = |P1Y|
var pattern = /[A-Z]+[0-9]{2}/
var phone = /\d{3}-\d{4}/
var ratio = sizeOf([1, 2, 3]) / 2
var scientific = 1.5e-3
var remainder = 10 mod 3
type UserId = String | Number | Null
type Users = Array<UserId>
@StreamCapable()
fun label(user: UserId, fallback: String = "guest"): String =
  user as String default fallback
---
do {
  var city = payload.address.city default "unknown"
  fun shout(value: String) = upper(value)
  ---
  {
    // selector tokens: .. .* .? .@ .& .^ plus key? and key!
    id: payload.id!,
    cityPresent: payload.address.city?,
    names: payload..name,
    allUsers: payload.users.*user,
    optional: payload.?nickname,
    attr: payload.user.@name,
    pair: payload.&id,
    meta: payload.^raw,
    nsLocal: soap#Envelope,
    dynamic: payload[payload.key],
    filtered: payload.users[?($.active)],
    range: (1 to 10)[0 to 1],
    perUser: ratio,
    lambda: payload.users map ((user, index) -> {
      (user.role): shout(user.name),
      row: "item $(index + 1)",
      simple: "hi $greeting",
      escaped: "cost is \$10",
      'content-type': user.'content-type',
      `retry-after`: user.`retry-after`,
      "double-key": user."double-key",
      similar: user.name ~= "Ada",
      allowed: not (user.age is Number and user.age < 18),
      tags: user.tags -- ["legacy"] ++ ["current"],
      updated: user update {
        case email at .email -> lower(email)
      },
      matched: user.role match {
        case role matches /admin|editor/ -> role
        case is String -> role
        else -> "other"
      },
      when: if (user.active) "yes" else if (user.invited) "maybe" else "no",
      skipped: unless (user.active) "off",
      legacy: using (rate = 1.1) rate * scientific,
      anonymous: payload.users map $,
      pairIndex: payload.users map $$,
      triple: payload.users mapObject $$$
    }),
    note: "line one
line two",
    /* block comment
       ++ and --- stay inside the comment */
    total: sum([ratio, remainder])
  }
}
