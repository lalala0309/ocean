Tôi đang phát triển hệ thống Ocean theo kiến trúc microservices, sử dụng:

React cho frontend.
Spring Boot cho các backend service.
MySQL để lưu dữ liệu.
FastAPI Python làm AI service.
Gemini để hiểu ngôn ngữ tự nhiên, phân tích nhu cầu và xếp hạng kết quả.
WebClient hoặc OpenFeign để các service giao tiếp với nhau.

Tôi cần xây dựng hoàn chỉnh chức năng AI tư vấn dịch vụ cho khách hàng.

Mục tiêu cuối cùng là:

Khách hàng có thể trò chuyện tự nhiên, không cần nói đúng tên dịch vụ.
AI hiểu được nhiều cách diễn đạt khác nhau.
AI có thể hỏi lại khách khi thiếu thông tin.
Hệ thống ghi nhớ ngữ cảnh qua nhiều lượt trò chuyện.
AI xác định dịch vụ phù hợp với nhu cầu.
Backend lấy các gói dịch vụ thật từ database.
Backend lọc chính xác các điều kiện như giá, trạng thái hoạt động và dịch vụ.
AI đọc tên và mô tả gói để chấm điểm mức độ phù hợp.
Hệ thống xếp hạng các gói từ phù hợp nhất đến ít phù hợp hơn.
Khách có thể yêu cầu so sánh các gói dịch vụ.
Khách có thể yêu cầu so sánh các nhà cung cấp.
AI giải thích vì sao gói hoặc nhà cung cấp đó được đề xuất.
AI tuyệt đối không được tự tạo serviceId, packageId, providerId, giá, đánh giá hoặc dữ liệu không tồn tại.
Java backend phải xác thực toàn bộ ID và ghép lại dữ liệu thật trước khi trả về frontend.

Hãy hướng dẫn và triển khai chức năng này theo đúng các nguyên tắc và giai đoạn dưới đây.

I. NGUYÊN TẮC KIẾN TRÚC

Hệ thống phải chia trách nhiệm rõ ràng.

1. Vai trò của Gemini

Gemini chỉ chịu trách nhiệm cho các công việc liên quan đến hiểu ngôn ngữ và suy luận, bao gồm:

Hiểu câu nói tự nhiên của khách.
Nhận diện ý định của khách.
Hiểu từ đồng nghĩa, từ gần nghĩa và cách diễn đạt không chính xác.
Hiểu ngữ cảnh của nhiều lượt hội thoại.
Xác định nhu cầu hiện tại.
Chọn dịch vụ phù hợp trong danh sách dịch vụ được backend cung cấp.
Xác định thông tin còn thiếu và đặt câu hỏi phù hợp.
Đọc tên và mô tả package.
Đánh giá package nào phù hợp hơn với nhu cầu.
Đánh giá provider nào phù hợp hơn với ưu tiên của khách.
Trả về điểm phù hợp.
Trả về lý do đề xuất.
Viết câu trả lời tự nhiên cho khách.

Gemini không phải là nguồn dữ liệu chính thức.

Gemini không được:

Tự tạo dịch vụ.
Tự tạo package.
Tự tạo nhà cung cấp.
Tự tạo ID.
Tự tạo giá.
Tự tạo đánh giá.
Tự tạo số lượt đặt.
Tự tạo số đơn hoàn thành.
Tự khẳng định một điều kiện mà backend không cung cấp.
Trả về bất kỳ ID nào không nằm trong dữ liệu đầu vào.
2. Vai trò của Java backend

Java backend là lớp điều phối và xác thực dữ liệu.

Java phải thực hiện:

Nhận tin nhắn từ React.
Lấy lịch sử hội thoại.
Lấy consulting context.
Lấy danh sách dịch vụ thật.
Gửi dữ liệu cần thiết sang Python AI.
Nhận kết quả phân tích từ AI.
Xác thực serviceId.
Lưu và cập nhật consulting context.
Lấy package thật theo serviceId.
Lọc package bằng các điều kiện chính xác.
Lấy provider thật.
Tính hoặc lấy các chỉ số thống kê thật.
Xác thực packageId và providerId.
Loại bỏ kết quả không hợp lệ.
Ghép kết quả AI với dữ liệu thật từ các microservice.
Sắp xếp kết quả.
Giới hạn số lượng kết quả hiển thị.
Trả response thống nhất về frontend.
Xử lý fallback nếu AI lỗi.
3. Vai trò của MySQL

MySQL là nguồn dữ liệu chính thức.

Tiếp tục sử dụng các bảng hiện tại, ví dụ:

services
service_categories
service_packages
providers
provider_profiles
bookings
reviews
service_images
service_package_images
discounts

Không yêu cầu thêm bảng thuộc tính mới trong giai đoạn này.

AI phải tận dụng các field văn bản hiện có như:

Đối với service:

serviceId
name
shortDescription
description
steps
notes
condition
categoryName
parentCategoryName

Đối với package:

packageId
serviceId
providerId
name
description
basePrice
durationMinutes
unit
isActive
discount nếu có
rating nếu hệ thống có
reviewCount nếu hệ thống có
bookingCount nếu hệ thống có

Đối với provider:

providerId
shopName
description
providerType
status
isOpen
averageRating
reviewCount
completedBookingCount
cancelRate
responseRate
lowestPrice
distance
travelFee
serviceNames
providerAvatarUrl

Chỉ sử dụng những field thực sự tồn tại trong hệ thống.

II. LUỒNG HOẠT ĐỘNG TỔNG THỂ

Luồng hoàn chỉnh phải như sau:

Khách gửi tin nhắn
→ React gọi chatbot-service
→ chatbot-service lấy lịch sử hội thoại
→ chatbot-service lấy consulting context
→ chatbot-service lấy catalog dịch vụ thật
→ chatbot-service gửi dữ liệu sang FastAPI
→ Gemini phân tích ý định và nhu cầu
→ Gemini chọn service hoặc hỏi thêm
→ Java xác thực serviceId
→ Java cập nhật consulting context
→ khách tiếp tục cung cấp thông tin
→ khi đủ dữ liệu, Java lấy package thật
→ Java lọc package theo điều kiện chính xác
→ Java gửi package còn lại sang AI
→ Gemini chấm điểm và xếp hạng package
→ Java xác thực packageId
→ Java ghép dữ liệu package thật
→ React hiển thị tối đa 3 package phù hợp nhất
→ nếu khách hỏi nhà cung cấp, Java lấy provider thật
→ Java lọc provider theo điều kiện chính xác
→ Gemini chấm điểm provider theo ưu tiên khách
→ Java xác thực providerId
→ React hiển thị tối đa 3 provider phù hợp nhất.

III. GIAI ĐOẠN 1: NHẬN DIỆN Ý ĐỊNH

AI phải nhận diện được các intent chính như:

GREETING
GENERAL_CONVERSATION
SERVICE_CONSULTING
SHOW_SERVICE_PACKAGES
COMPARE_PACKAGES
SHOW_PROVIDERS
COMPARE_PROVIDERS
SELECT_PACKAGE
SELECT_PROVIDER
RESET_CONSULTING
UNKNOWN

Ví dụ:

Khách nói:

“Nhà tôi sắp có một bữa tiệc nhỏ.”

AI phải hiểu đây là SERVICE_CONSULTING.

Khách nói:

“Cho tôi xem các gói dưới 2 triệu.”

AI phải hiểu đây là SHOW_SERVICE_PACKAGES.

Khách nói:

“Gói nào được đánh giá tốt hơn?”

AI phải hiểu đây là COMPARE_PACKAGES.

Khách nói:

“Shop nào uy tín hơn?”

AI phải hiểu đây là COMPARE_PROVIDERS.

Khách nói:

“Tôi muốn chỗ gần nhà.”

AI phải cập nhật ưu tiên provider là distance.

Khách nói:

“Tôi chỉ cần nơi uy tín, giá không quan trọng.”

AI phải cập nhật ưu tiên là rating, reviewCount và completedBookingCount, đồng thời giảm tầm quan trọng của giá.

IV. GIAI ĐOẠN 2: CHỌN DỊCH VỤ THEO Ý NGHĨA

Java gửi cho AI:

Tin nhắn hiện tại.
Lịch sử hội thoại.
Consulting context.
Danh sách dịch vụ thật.

Ví dụ request:

{
"message": "Nhà tôi có một bữa tiệc nhỏ",
"history": [],
"consultingContext": {},
"availableServices": [
{
"serviceId": 5,
"serviceName": "Nấu ăn tận nhà",
"description": "Nhân viên đến tận nhà để nấu ăn theo yêu cầu",
"categoryName": "Nấu ăn",
"parentCategoryName": "Dịch vụ gia đình"
},
{
"serviceId": 9,
"serviceName": "Chăm sóc thú cưng",
"description": "Tắm rửa và chăm sóc vật nuôi",
"categoryName": "Thú cưng",
"parentCategoryName": "Dịch vụ thú cưng"
}
]
}

AI phải chọn service dựa trên ý nghĩa, không chỉ so khớp từ khóa.

Ví dụ AI trả:

{
"intent": "SERVICE_CONSULTING",
"confidence": 0.92,
"action": "ASK_MORE",
"reply": "Buổi tiệc của bạn khoảng bao nhiêu người và ngân sách dự kiến là bao nhiêu?",
"consultingDraft": {
"need": "Tổ chức tiệc nhỏ tại nhà",
"selectedService": {
"serviceId": 5,
"serviceName": "Nấu ăn tận nhà"
}
}
}

Java phải xác thực serviceId bằng dữ liệu thật.

Nếu serviceId không tồn tại hoặc không hoạt động thì không được lưu.

V. GIAI ĐOẠN 3: QUẢN LÝ HỘI THOẠI NHIỀU LƯỢT

Hệ thống phải lưu consulting context theo session.

Ví dụ context:

{
"need": "Tổ chức tiệc nhỏ tại nhà",
"quantity": 5,
"budget": {
"maxPrice": 2000000,
"inclusive": false
},
"preferredTime": null,
"location": null,
"selectedService": {
"serviceId": 5,
"serviceName": "Nấu ăn tận nhà"
},
"packagePreferences": {
"priorities": []
},
"providerPreferences": {
"priorities": []
}
}

Khách có thể trả lời ngắn:

“Khoảng 5 người.”

AI phải hiểu câu này liên quan đến câu hỏi trước đó.

Khách nói tiếp:

“Dưới 2 triệu.”

AI phải cập nhật ngân sách mà không xóa dữ liệu số người.

Java phải merge consultingDraft mới với context cũ.

Không được ghi đè toàn bộ context nếu AI chỉ cập nhật một field.

VI. GIAI ĐOẠN 4: XÁC ĐỊNH KHI NÀO ĐỦ THÔNG TIN

AI phải quyết định:

Hỏi thêm.
Hiển thị package.
Hiển thị provider.
So sánh package.
So sánh provider.

Không phải dịch vụ nào cũng cần cùng loại thông tin.

Ví dụ dịch vụ tiệc có thể cần:

Số người.
Ngân sách.
Thời gian.
Địa điểm.

Dịch vụ chăm sóc thú cưng có thể cần:

Loại vật nuôi.
Kích thước hoặc cân nặng.
Tình trạng lông.
Dịch vụ mong muốn.

Tuy nhiên trong giai đoạn hiện tại không viết cứng quá nhiều if-else cho từng dịch vụ.

Gemini dựa trên tên, mô tả dịch vụ và context để xác định câu hỏi hợp lý.

AI không nên hỏi quá nhiều câu cùng lúc.

Mỗi lượt ưu tiên hỏi một hoặc hai thông tin quan trọng nhất.

VII. GIAI ĐOẠN 5: JAVA LẤY VÀ LỌC PACKAGE THẬT

Khi action là SHOW_SERVICE_PACKAGES hoặc COMPARE_PACKAGES:

Java lấy package theo selectedServiceId.

Java phải lọc trước bằng các điều kiện chính xác:

package.isActive = true
package.serviceId đúng với service đã chọn
provider đang hoạt động nếu có yêu cầu
minPrice
maxPrice
discount nếu có
khu vực phục vụ nếu có dữ liệu
thời gian hoạt động nếu có dữ liệu
providerId nếu khách đã chọn provider
sort giá nếu khách yêu cầu rõ ràng

Ví dụ khách nói:

“Cho tôi xem gói dưới 2 triệu.”

Java phải thực hiện phép so sánh giá.

Không giao việc kiểm tra giá chính xác cho Gemini.

Nếu maxPriceInclusive = false:

basePrice < maxPrice

Nếu maxPriceInclusive = true:

basePrice <= maxPrice

Sau khi lọc, nếu không còn package thì trả kết quả rỗng và thông báo rõ ràng.

Không gửi danh sách rỗng sang AI.

VIII. GIAI ĐOẠN 6: AI CHẤM ĐIỂM PACKAGE

Java gửi các package còn lại sang endpoint Python:

POST /ai/chatbot/recommend-packages

Request:

{
"consultingContext": {
"need": "Tổ chức tiệc nhỏ tại nhà",
"quantity": 5,
"budget": {
"maxPrice": 2000000
},
"packagePreferences": {
"priorities": [
"RATING",
"VALUE_FOR_MONEY"
]
}
},
"selectedService": {
"serviceId": 5,
"serviceName": "Nấu ăn tận nhà"
},
"packages": [
{
"packageId": 101,
"providerId": 20,
"name": "Gói gia đình nhỏ",
"description": "Phù hợp cho nhóm từ 3 đến 6 người",
"basePrice": 1500000,
"durationMinutes": 120,
"unit": "gói",
"averageRating": 4.9,
"reviewCount": 180,
"bookingCount": 650
}
]
}

Gemini phải đánh giá từng package dựa trên:

Mức độ phù hợp với nhu cầu chính.
Quy mô hoặc số lượng.
Ngân sách.
Mục đích sử dụng.
Tên package.
Mô tả package.
Giá.
Thời lượng.
Rating.
Số lượt đánh giá.
Số lượt đặt.
Ưu tiên cụ thể của khách.

Gemini chỉ được trả tối đa 3 package.

Response:

{
"recommendedPackages": [
{
"packageId": 101,
"score": 0.96,
"reason": "Phù hợp nhất với nhóm 5 người, nằm trong ngân sách và có đánh giá cao.",
"highlights": [
"Phù hợp nhóm từ 3 đến 6 người",
"Đánh giá trung bình 4.9/5",
"Giá nằm trong ngân sách",
"Có nhiều lượt khách sử dụng"
],
"warnings": []
}
]
}

Quy tắc:

score nằm trong khoảng 0 đến 1.
Không trả packageId ngoài danh sách input.
Không trả package trùng nhau.
Không tự tạo dữ liệu.
reason phải dựa trên dữ liệu input.
highlights phải dựa trên dữ liệu thật.
Nếu package có điểm yếu, có thể trả warnings.
Nếu không có package thật sự phù hợp thì trả mảng rỗng.
IX. CÁCH XẾP HẠNG PACKAGE

Không sử dụng một công thức cố định duy nhất cho mọi khách.

Tuy nhiên, cần có quy tắc nền để kết quả ổn định.

Backend hoặc AI có thể sử dụng các nhóm tiêu chí:

Need match.
Budget match.
Quantity or scope match.
Rating quality.
Review reliability.
Booking popularity.
Value for money.
Duration suitability.

Ưu tiên của khách phải ảnh hưởng đến thứ tự.

Ví dụ:

Khách muốn “được đánh giá cao”:

Rating và reviewCount quan trọng hơn giá.

Khách muốn “rẻ nhất”:

Giá quan trọng hơn rating, nhưng vẫn phải loại các gói quá kém phù hợp.

Khách muốn “đáng tiền”:

So sánh mức độ phù hợp, giá, nội dung gói, rating và số lượt sử dụng.

Khách muốn “phù hợp nhất”:

Need match là tiêu chí quan trọng nhất.

Không để AI tùy ý chấm điểm không có căn cứ.

Prompt phải yêu cầu AI giải thích từng kết quả bằng dữ liệu đầu vào.

X. JAVA XÁC THỰC KẾT QUẢ PACKAGE

Java phải tạo map:

packageId → package thật.

Với từng recommendation từ AI:

Đọc packageId.
Kiểm tra packageId có trong danh sách đã gửi không.
Kiểm tra score hợp lệ.
Loại package trùng.
Giới hạn tối đa 3.
Ghép score, reason, highlights vào package thật.
Sắp xếp score giảm dần.

Nếu AI trả packageId không tồn tại thì loại bỏ.

Không trả dữ liệu do AI tự tạo.

Kết quả cuối cùng gửi React:

{
"action": "CONSULTING_SHOW_PACKAGES",
"message": "Mình đã chọn các gói phù hợp nhất với nhu cầu của bạn.",
"items": [
{
"packageId": 101,
"providerId": 20,
"name": "Gói gia đình nhỏ",
"description": "Phù hợp cho nhóm từ 3 đến 6 người",
"basePrice": 1500000,
"durationMinutes": 120,
"averageRating": 4.9,
"reviewCount": 180,
"matchScore": 0.96,
"matchReason": "Phù hợp nhất với nhóm 5 người, nằm trong ngân sách và có đánh giá cao.",
"highlights": [
"Phù hợp nhóm từ 3 đến 6 người",
"Đánh giá trung bình 4.9/5",
"Giá nằm trong ngân sách"
],
"rank": 1,
"recommended": true
}
]
}

XI. QUY TẮC HIỂN THỊ PACKAGE

React hiển thị tối đa 3 package.

Không cố định phải đủ 3.

Có 1 package phù hợp: hiển thị 1.
Có 2 package phù hợp: hiển thị 2.
Có từ 3 package phù hợp trở lên: hiển thị top 3.
Không có package phù hợp: hiển thị thông báo và không hiển thị card sai.

Gói đứng đầu được đánh dấu:

“Phù hợp nhất”

Có thể hiển thị matchScore dưới dạng phần trăm, nhưng cần ghi rõ đây là “mức độ phù hợp”, không phải đánh giá sao.

Ví dụ:

Mức độ phù hợp: 96%
Đánh giá khách hàng: 4.9/5

Không được nhầm hai loại điểm này.

Nếu muốn cho khách xem thêm, có thể thêm nút:

“Xem thêm các gói khác”

Nhưng kết quả đề xuất ban đầu chỉ tối đa 3.

XII. GIAI ĐOẠN 7: SO SÁNH PACKAGE

Khách có thể hỏi:

“Gói nào tốt hơn?”
“Gói nào được đánh giá cao hơn?”
“Gói nào đáng tiền hơn?”
“So sánh hai gói này.”
“Gói nào hợp với tôi nhất?”

AI phải hiểu tiêu chí so sánh.

Java gửi package thật cùng các thông tin:

Giá.
Mô tả.
Thời lượng.
Rating.
Review count.
Booking count.
Provider.
Discount.
Match score trước đó nếu có.

AI trả một kết quả so sánh có cấu trúc:

{
"comparisonType": "PACKAGE",
"recommendedId": 101,
"summary": "Gói gia đình nhỏ phù hợp với nhu cầu hiện tại hơn.",
"items": [
{
"packageId": 101,
"strengths": [
"Phù hợp với 5 người",
"Giá thấp hơn",
"Đánh giá cao hơn"
],
"weaknesses": [
"Thời lượng ngắn hơn"
]
},
{
"packageId": 102,
"strengths": [
"Phạm vi phục vụ rộng hơn"
],
"weaknesses": [
"Giá cao hơn",
"Quy mô lớn hơn nhu cầu"
]
}
]
}

AI phải nói rõ:

Gói nào được đánh giá cao hơn.
Gói nào có nhiều đánh giá đáng tin cậy hơn.
Gói nào rẻ hơn.
Gói nào phù hợp hơn với nhu cầu hiện tại.
Không đồng nhất “rating cao nhất” với “phù hợp nhất”.

Ví dụ:

Một gói có rating 4.9 nhưng dành cho 10–20 người.

Một gói có rating 4.8 nhưng phù hợp chính xác với nhóm 5 người.

Trong trường hợp đó:

Gói đầu được đánh giá cao hơn.
Gói thứ hai phù hợp hơn với nhu cầu.

AI phải giải thích rõ sự khác nhau này.

XIII. GIAI ĐOẠN 8: LẤY VÀ LỌC PROVIDER

Khi khách muốn xem hoặc so sánh nhà cung cấp:

Java phải lấy danh sách provider thật có cung cấp service hoặc package tương ứng.

Java lọc trước:

Provider đang hoạt động.
Provider đã được duyệt.
Provider có cung cấp đúng dịch vụ.
Provider đang mở nếu khách yêu cầu sử dụng ngay.
Provider phục vụ khu vực của khách nếu có dữ liệu.
Provider nằm trong khoảng cách tối đa nếu khách yêu cầu.
Giá nằm trong ngân sách nếu có thể xác định.
Có nhân viên hoặc lịch trống nếu hệ thống có dữ liệu.
Loại các provider không hợp lệ.

Java tính khoảng cách nếu có tọa độ của khách và provider.

Không để Gemini tự tính khoảng cách từ địa chỉ văn bản.

XIV. GIAI ĐOẠN 9: AI CHẤM ĐIỂM PROVIDER

Tạo endpoint:

POST /ai/chatbot/recommend-providers

Request:

{
"consultingContext": {
"need": "Tổ chức tiệc nhỏ tại nhà",
"quantity": 5,
"budget": {
"maxPrice": 2000000
},
"providerPreferences": {
"priorities": [
"REPUTATION",
"RATING"
]
}
},
"selectedService": {
"serviceId": 5,
"serviceName": "Nấu ăn tận nhà"
},
"selectedPackage": {
"packageId": 101,
"packageName": "Gói gia đình nhỏ"
},
"providers": [
{
"providerId": 20,
"shopName": "Happy Home",
"averageRating": 4.9,
"reviewCount": 620,
"completedBookingCount": 3200,
"cancelRate": 0.02,
"responseRate": 0.96,
"distanceKm": 1.2,
"lowestPrice": 1500000,
"travelFee": 30000,
"isOpen": true,
"description": "Chuyên phục vụ tiệc gia đình tại nhà"
}
]
}

Gemini đánh giá provider dựa trên:

Mức độ phù hợp với dịch vụ.
Rating.
Review count.
Completed booking count.
Cancel rate.
Response rate.
Khoảng cách.
Giá.
Travel fee.
Trạng thái mở cửa.
Mô tả.
Nhu cầu và ưu tiên hiện tại của khách.

Gemini trả:

{
"recommendedProviders": [
{
"providerId": 20,
"score": 0.95,
"reason": "Nhà cung cấp này phù hợp nhất vì có đánh giá cao, nhiều đơn hoàn thành và nằm gần khách.",
"highlights": [
"Đánh giá trung bình 4.9/5",
"Hơn 3.200 đơn hoàn thành",
"Cách khách khoảng 1.2 km",
"Đang mở cửa"
],
"warnings": []
}
]
}

Chỉ trả tối đa 3 provider.

XV. CÁCH HIỂU ƯU TIÊN NHÀ CUNG CẤP

Khách có thể nói:

“Tôi muốn shop uy tín.”

AI phải ưu tiên:

averageRating
reviewCount
completedBookingCount
cancelRate thấp
responseRate cao

Khách nói:

“Tôi muốn chỗ gần nhà.”

AI phải ưu tiên:

distanceKm
travelFee
isOpen
khả năng phục vụ khu vực

Khách nói:

“Tôi muốn rẻ nhất.”

AI phải ưu tiên:

lowestPrice
discount
travelFee

Nhưng vẫn phải bảo đảm provider cung cấp đúng dịch vụ và đủ điều kiện.

Khách nói:

“Tôi cần làm ngay hôm nay.”

AI phải ưu tiên:

isOpen
availability
distance
responseRate

Khách nói:

“Giá không quan trọng, tôi cần nơi tốt nhất.”

AI phải ưu tiên:

rating
reviewCount
completedBookingCount
cancelRate
mức phù hợp chuyên môn
XVI. SO SÁNH PROVIDER

Khách có thể hỏi:

“Shop nào được đánh giá cao hơn?”
“Shop nào uy tín hơn?”
“Shop nào gần hơn?”
“Shop nào rẻ hơn?”
“Shop nào đáng chọn hơn?”
“So sánh hai nhà cung cấp này.”

Phải phân biệt rõ:

Nhà cung cấp có rating cao hơn.
Nhà cung cấp có nhiều review đáng tin cậy hơn.
Nhà cung cấp có nhiều đơn hoàn thành hơn.
Nhà cung cấp gần hơn.
Nhà cung cấp rẻ hơn.
Nhà cung cấp phù hợp hơn với nhu cầu hiện tại.

Ví dụ:

Provider A:

Rating 5.0
4 reviews
20 đơn hoàn thành

Provider B:

Rating 4.8
800 reviews
4.000 đơn hoàn thành

AI không được khẳng định Provider A chắc chắn uy tín hơn chỉ vì rating cao hơn.

AI phải giải thích rằng Provider B có mức độ tin cậy thống kê cao hơn do có nhiều đánh giá và nhiều đơn hoàn thành.

XVII. KHÔNG DÙNG RATING THÔ MỘT CÁCH SAI LỆCH

Để xếp hạng chính xác hơn, backend nên tính thêm adjusted rating hoặc Bayesian rating thay vì chỉ dùng averageRating.

Ví dụ:

adjustedRating =
(v / (v + m)) × R
+
(m / (v + m)) × C

Trong đó:

R là rating trung bình của provider hoặc package.
v là số lượt đánh giá.
m là số lượt đánh giá tối thiểu để kết quả có độ tin cậy.
C là rating trung bình toàn hệ thống.

Giá trị adjustedRating được backend tính trước rồi gửi sang AI.

Gemini không tự tính toán công thức phức tạp.

Điều này tránh trường hợp:

Provider có 5.0 điểm nhưng chỉ có 1 review.
Provider có 4.8 điểm với 1.000 review.

Backend cũng có thể chuẩn hóa các chỉ số trước khi gửi cho AI.

XVIII. CÁCH CHẤM ĐIỂM NÊN ỔN ĐỊNH

Không nên hoàn toàn giao điểm cuối cùng cho Gemini theo cảm tính.

Thiết kế tốt nhất là hybrid ranking.

Tầng 1: Hard filter bằng Java

Loại các kết quả không đáp ứng điều kiện bắt buộc.

Tầng 2: Backend tính feature score

Backend chuẩn hóa các chỉ số như:

ratingScore
reviewConfidenceScore
completedBookingScore
priceScore
distanceScore
responseScore
cancellationScore
availabilityScore

Các điểm nằm trong khoảng 0 đến 1.

Tầng 3: AI hiểu ưu tiên khách

AI trả về các priority hoặc weight phù hợp.

Ví dụ khách cần uy tín:

{
"weights": {
"needMatch": 0.30,
"rating": 0.20,
"reviewConfidence": 0.20,
"completedBookings": 0.15,
"responseRate": 0.10,
"price": 0.05
}
}

Tầng 4: Java tính điểm cuối cùng

Java tính:

finalScore =
needMatch × weightNeedMatch

ratingScore × weightRating
reviewConfidenceScore × weightReview
completedBookingScore × weightBooking
priceScore × weightPrice
distanceScore × weightDistance
responseScore × weightResponse
availabilityScore × weightAvailability

Tổng weight phải bằng 1.

Gemini có thể cung cấp semanticNeedMatch và đề xuất trọng số.

Java tính điểm số cuối cùng để bảo đảm ổn định và kiểm soát được.

Nếu chưa muốn triển khai feature scoring trong phiên bản đầu, có thể cho Gemini chấm điểm trực tiếp.

Tuy nhiên kiến trúc cuối cùng nên chuyển sang hybrid ranking để kết quả chính xác, dễ kiểm thử và dễ giải thích hơn.

XIX. CÁC RESPONSE TYPE THỐNG NHẤT

Chatbot response nên có cấu trúc chung:

{
"sessionId": "abc-123",
"message": "Nội dung trả lời tự nhiên",
"intent": "SHOW_SERVICE_PACKAGES",
"action": "CONSULTING_SHOW_PACKAGES",
"consultingContext": {},
"items": [],
"comparison": null,
"suggestions": [
"So sánh các gói",
"Xem nhà cung cấp",
"Thay đổi ngân sách"
]
}

Các action có thể gồm:

CHAT_REPLY
CONSULTING_ASK_MORE
CONSULTING_SHOW_SERVICES
CONSULTING_SHOW_PACKAGES
CONSULTING_COMPARE_PACKAGES
CONSULTING_SHOW_PROVIDERS
CONSULTING_COMPARE_PROVIDERS
CONSULTING_SELECTED_PACKAGE
CONSULTING_SELECTED_PROVIDER
CONSULTING_NO_RESULT
CONSULTING_ERROR

Frontend dựa trên action để render đúng loại card.

XX. FALLBACK KHI GEMINI LỖI

Phải xử lý:

Timeout.
Quota.
Mất kết nối.
JSON không hợp lệ.
AI trả ID sai.
AI trả danh sách rỗng.
AI trả dữ liệu trùng.
AI trả score ngoài khoảng 0 đến 1.

Fallback package:

Java vẫn sử dụng danh sách đã lọc chính xác.
Sắp xếp theo tiêu chí rõ ràng mà khách yêu cầu.
Nếu khách yêu cầu rating, sắp xếp adjustedRating giảm dần.
Nếu khách yêu cầu rẻ, sắp xếp giá tăng dần.
Nếu không có ưu tiên, sắp xếp theo rating, reviewCount và bookingCount.
Chỉ trả tối đa 3.
Thông báo rằng hệ thống chưa thể phân tích chi tiết bằng AI.

Fallback provider:

Uy tín: adjustedRating, reviewCount, completedBookingCount.
Gần: distance tăng dần.
Rẻ: totalPrice tăng dần.
Nhanh: isOpen, availability, responseRate, distance.
Mặc định: adjustedRating, completedBookingCount, distance.

Không để toàn bộ chatbot thất bại chỉ vì endpoint ranking AI lỗi.

XXI. YÊU CẦU VỀ PROMPT GEMINI

Prompt hệ thống cho Gemini phải nhấn mạnh:

Chỉ sử dụng dữ liệu được cung cấp.
Không tự tạo ID hoặc thông tin.
Chỉ chọn ID có trong danh sách.
Nếu không đủ dữ liệu phải nói không đủ dữ liệu.
Nếu không có kết quả phù hợp phải trả mảng rỗng.
Không ép chọn kết quả.
Lý do phải dựa trên dữ liệu thật.
Phân biệt rating với mức độ phù hợp.
Phân biệt được đánh giá cao nhất với phù hợp nhất.
Trả JSON đúng schema.
Không kèm markdown.
Không viết thêm nội dung ngoài JSON.
Không trả quá 3 kết quả.
Score trong khoảng 0 đến 1.
Không trả kết quả trùng.
Không suy đoán giá trị thiếu.
XXII. YÊU CẦU VỀ CHẤT LƯỢNG DỮ LIỆU

Vì không thêm bảng thuộc tính riêng, tên và mô tả service/package phải rõ ràng.

Không nên ghi:

“Gói cơ bản.”

Nên ghi:

“Phù hợp cho nhóm từ 3 đến 6 người, sử dụng cho bữa ăn gia đình, sinh nhật nhỏ hoặc họp mặt tại nhà.”

Mô tả package nên thể hiện:

Phù hợp với đối tượng nào.
Số lượng hoặc phạm vi.
Trường hợp sử dụng.
Nội dung thực hiện.
Thời gian.
Giới hạn.
Điều kiện.
Những gì không bao gồm.

Mô tả provider nên thể hiện:

Chuyên môn chính.
Khu vực phục vụ.
Kinh nghiệm.
Điểm mạnh.
Loại khách hàng phù hợp.
XXIII. CÁC GIAI ĐOẠN TRIỂN KHAI

Hãy triển khai theo thứ tự sau.

Phase 1: Chuẩn hóa request và response chatbot
Tạo DTO request.
Tạo DTO response.
Chuẩn hóa intent.
Chuẩn hóa action.
Chuẩn hóa consulting context.
Kiểm tra lưu context theo session.
Kiểm tra lịch sử hội thoại.
Phase 2: Hoàn thiện chọn service theo ngữ nghĩa
Java lấy available services.
Gửi service catalog sang FastAPI.
Gemini chọn service.
Java xác thực serviceId.
AI hỏi thêm nếu thiếu thông tin.
Merge consulting context.
Test nhiều cách diễn đạt.
Phase 3: Hoàn thiện package retrieval và hard filter
Tạo API lấy package theo serviceId.
Chỉ lấy package active.
Lọc theo giá.
Lọc provider.
Lọc discount.
Lọc trạng thái.
Xử lý không có package.
Viết unit test cho filter.
Phase 4: Xây endpoint AI ranking package
Tạo request model Python.
Tạo response model Python.
Viết prompt package ranking.
Parse JSON.
Validate packageId.
Validate score.
Loại trùng.
Giới hạn tối đa 3.
Viết fallback.
Phase 5: Java tích hợp package ranking
Tạo AiPackageRecommendationClient.
Gọi endpoint Python.
Map kết quả.
Xác thực ID.
Ghép dữ liệu thật.
Sắp xếp.
Trả top 3.
Test AI lỗi.
Test AI trả ID sai.
Test không có kết quả.
Phase 6: Hiển thị package card trên React
Hiển thị tên.
Ảnh.
Giá.
Discount.
Thời lượng.
Rating.
Review count.
Match score.
Match reason.
Highlights.
Nhãn “Phù hợp nhất”.
Nút xem chi tiết.
Nút chọn gói.
Nút so sánh.
Phase 7: Hoàn thiện compare packages
Cho phép khách chọn hai hoặc ba package.
Hoặc sử dụng các package gần nhất trong context.
Java lấy lại dữ liệu package thật.
AI so sánh theo tiêu chí khách hỏi.
Trả strengths và weaknesses.
Phân biệt rating cao hơn và phù hợp hơn.
Hiển thị bảng hoặc card so sánh trên React.
Phase 8: Chuẩn bị dữ liệu provider recommendation
Tạo DTO provider.
Lấy rating.
Lấy reviewCount.
Lấy completedBookingCount.
Lấy cancelRate.
Lấy responseRate.
Lấy distance.
Lấy lowestPrice.
Lấy travelFee.
Lấy isOpen.
Chỉ dùng dữ liệu thật.
Tính adjustedRating nếu có thể.
Phase 9: Xây AI ranking provider
Tạo endpoint recommend-providers.
Viết prompt provider ranking.
Nhận biết ưu tiên: uy tín, gần, rẻ, nhanh.
Trả providerId, score, reason, highlights.
Validate ID.
Giới hạn top 3.
Viết fallback.
Phase 10: Hiển thị provider card và compare provider
Hiển thị tên shop.
Avatar.
Rating.
Review count.
Số đơn hoàn thành.
Khoảng cách.
Giá thấp nhất.
Phí di chuyển.
Trạng thái mở cửa.
Match score.
Lý do đề xuất.
Nút xem shop.
Nút chọn nhà cung cấp.
Nút so sánh.
Phase 11: Hybrid ranking

Sau khi phiên bản AI ranking trực tiếp hoạt động ổn định:

Chuẩn hóa feature score.
Gemini chỉ xác định semantic need match và weights.
Java tính final score.
Ghi log các thành phần điểm.
Có thể giải thích điểm.
Tăng tính ổn định.
Viết unit test chính xác.
Phase 12: Cache và tối ưu
Cache service catalog bằng Caffeine hoặc Redis.
TTL khoảng 5 phút.
Cache dữ liệu thống kê provider nếu phù hợp.
Không cache dữ liệu thay đổi nhanh quá lâu.
Thêm timeout.
Circuit breaker.
Retry có kiểm soát.
Log thời gian xử lý.
Không log dữ liệu nhạy cảm.
XXIV. TEST CASE BẮT BUỘC

Hãy xây dựng test cho các trường hợp:

Khách nói đúng tên dịch vụ.
Khách nói không đúng tên nhưng cùng ý nghĩa.
Khách trả lời ngắn theo ngữ cảnh.
Khách đổi nhu cầu giữa cuộc trò chuyện.
Khách đặt ngân sách.
Khách nói “dưới” và “không quá”.
Không có package đúng giá.
AI trả serviceId sai.
AI trả packageId sai.
AI trả providerId sai.
AI trả JSON lỗi.
AI timeout.
Chỉ có một package phù hợp.
Có hơn ba package phù hợp.
Hai package rating gần bằng nhau.
Package rating cao nhưng không đúng nhu cầu.
Provider 5 sao nhưng ít review.
Provider 4.8 sao nhưng rất nhiều review.
Khách ưu tiên uy tín.
Khách ưu tiên gần.
Khách ưu tiên giá rẻ.
Khách cần dùng ngay.
Khách yêu cầu so sánh package.
Khách yêu cầu so sánh provider.
Không có provider phù hợp.
Provider đóng cửa.
Provider ngoài khu vực.
Context cũ không được reset ngoài ý muốn.
Khách yêu cầu bắt đầu lại.
Frontend render đúng action.
XXV. KẾT QUẢ CUỐI CÙNG CẦN ĐẠT

Sau khi hoàn thành, hệ thống phải xử lý được cuộc hội thoại như sau:

Khách:

“Nhà tôi sắp có một buổi tiệc nhỏ.”

AI:

“Buổi tiệc của bạn khoảng bao nhiêu người?”

Khách:

“Khoảng 5 người.”

AI:

“Ngân sách dự kiến của bạn là bao nhiêu?”

Khách:

“Dưới 2 triệu, tôi muốn gói được đánh giá tốt.”

Hệ thống:

Hiểu dịch vụ là nấu ăn tận nhà.
Lấy package thật.
Lọc package dưới 2 triệu.
Xếp hạng dựa trên nhu cầu và đánh giá.
Hiển thị tối đa 3 package.
Đánh dấu package phù hợp nhất.
Giải thích bằng dữ liệu thật.

Khách:

“Trong các gói này gói nào đáng tiền nhất?”

Hệ thống:

Lấy dữ liệu thật của các package.
So sánh giá, nội dung, rating, số review và mức phù hợp.
Chọn gói đáng tiền hơn.
Giải thích ưu và nhược điểm.

Khách:

“Shop nào uy tín nhất?”

Hệ thống:

Lấy provider thật của package hoặc service.
Lọc provider hợp lệ.
So sánh adjustedRating, reviewCount, completedBookingCount, cancelRate và responseRate.
Hiển thị tối đa 3 provider.
Giải thích provider nào được đánh giá cao nhất và provider nào phù hợp nhất.

Khách:

“Tôi muốn shop gần hơn.”

Hệ thống:

Cập nhật ưu tiên.
Xếp hạng lại provider.
Ưu tiên khoảng cách, phí di chuyển, trạng thái mở cửa và khả năng phục vụ.
Không mất context dịch vụ và package trước đó.

Hãy hướng dẫn triển khai từng phase theo thứ tự.

Ở mỗi phase, hãy cung cấp:

Mục tiêu của phase.
Những file cần tạo.
Những file cần sửa.
Code đầy đủ cho từng file.
Vị trí package Java hoặc thư mục Python.
Cấu hình application.yml cần thêm.
API request và response mẫu.
Cách chạy.
Cách test bằng Postman.
Kết quả mong đợi.
Các lỗi thường gặp.
Chỉ chuyển sang phase tiếp theo sau khi phase hiện tại đã test thành công.

Không được hướng dẫn chung chung.

Không được bỏ qua bước xác thực ID.

Không được để Gemini tự tạo dữ liệu.

Không được sửa database nếu chưa thật sự cần thiết.

Chỉ ghi đè trường khách thay đổi
Chỉ xóa các trường phụ thuộc đã mất hiệu lực
Giữ lại các trường vẫn còn hợp lý

Khách đổi ý
→ AI nhận diện trường bị thay đổi
→ Java ghi đè context cũ
→ Java xóa các lựa chọn phụ thuộc không còn hợp lệ
→ đánh dấu kết quả cũ hết hiệu lực
→ lấy lại dữ liệu thật
→ lọc lại
→ xếp hạng lại
→ hiển thị kết quả mới

Ưu tiên giải pháp phù hợp với kiến trúc Ocean hiện tại và có thể dùng lâu dài cho hệ thống thật.




Theo mình, để dễ phát triển và dễ test, bạn nên chia thành 10 giai đoạn như sau:

Giai đoạn	Nội dung chính
Phase 1. Chuẩn hóa Chatbot & Context	- Chuẩn hóa Request/Response
- Thiết kế ConsultingContext
- Lưu lịch sử hội thoại
- Merge context nhiều lượt
- Reset context
Phase 2. AI hiểu nhu cầu & chọn Service	- Gửi catalog dịch vụ sang AI
- AI nhận diện Intent
- AI chọn Service theo ngữ nghĩa
- Hỏi thêm khi thiếu thông tin
- Java xác thực serviceId
Phase 3. Hội thoại linh hoạt	- Khách hỏi không theo thứ tự
- Khách đổi ý giữa chừng
- Cập nhật context
- Xác định khi nào đủ dữ liệu để tư vấn
Phase 4. Lọc Package bằng Java	- Lấy package thật theo service
- Lọc giá, trạng thái, provider...
- Xử lý không có package
- Fallback khi dữ liệu không đủ
Phase 5. AI Ranking Package	- AI đọc package
- Chấm điểm mức độ phù hợp
- Trả score, reason, highlights
- Java xác thực packageId
- Hiển thị Top 3 package
Phase 6. Compare Package	- So sánh các package
- Phân tích ưu/nhược điểm
- Gói phù hợp nhất vs gói được đánh giá cao nhất
- Giải thích lý do
Phase 7. Lọc & Chuẩn hóa Provider	- Lấy provider theo service/package
- Tính rating, review, completed booking, distance...
- Lọc provider hợp lệ
Phase 8. AI Ranking Provider	- AI xếp hạng provider theo nhu cầu (uy tín, gần, rẻ...)
- Trả score, reason, highlights
- Java xác thực providerId
- Hiển thị Top 3 provider
Phase 9. Compare Provider	- So sánh nhà cung cấp
- Phân tích uy tín, giá, khoảng cách, kinh nghiệm
- Giải thích vì sao nên chọn
Phase 10. UI & Hoàn thiện	- Hiển thị card Service/Package/Provider
- Nút So sánh, Chọn gói, Chọn nhà cung cấp
- Fallback khi AI lỗi
- Cache dữ liệu
- Kiểm thử toàn bộ luồng



LỘ TRÌNH HOÀN THIỆN AI TƯ VẤN CHO OCEAN
MỤC TIÊU CUỐI CÙNG

Khách hàng có thể:

Nói tự nhiên, không cần đúng tên dịch vụ.
Cung cấp thông tin không theo thứ tự.
Thay đổi ngân sách, số lượng, dịch vụ hoặc ưu tiên bất kỳ lúc nào.
Nhận tối đa 3 gói phù hợp nhất.
So sánh các gói dịch vụ.
Nhận tối đa 3 nhà cung cấp phù hợp nhất.
So sánh nhà cung cấp.
Được giải thích rõ vì sao hệ thống đề xuất kết quả đó.

Kiến trúc chung:

Khách gửi tin nhắn
→ AI hiểu ý và cập nhật nhu cầu
→ Java lấy dữ liệu thật
→ Java lọc điều kiện chắc chắn
→ AI đánh giá mức độ phù hợp
→ Java xác thực ID và dữ liệu
→ React hiển thị kết quả
PHẦN A — ƯU TIÊN HOÀN THIỆN TRƯỚC

Đây là phần bắt buộc phải làm trước để có chức năng tư vấn hoàn chỉnh và có thể demo ổn định.

PHASE 1 — CHUẨN HÓA CHATBOT VÀ CONSULTING CONTEXT
Mục tiêu

Tạo nền tảng để chatbot nhớ được khách đang cần gì qua nhiều lượt hội thoại.

Các phần cần làm
Chuẩn hóa request từ React gửi đến chatbot-service:
{
  "sessionId": "abc-123",
  "message": "Tôi cần dịch vụ cho khoảng 5 người"
}
Chuẩn hóa response chung:
{
  "sessionId": "abc-123",
  "message": "Nội dung trả lời",
  "intent": "SERVICE_CONSULTING",
  "action": "CONSULTING_ASK_MORE",
  "consultingContext": {},
  "items": [],
  "comparison": null,
  "suggestions": []
}
Thiết kế ConsultingContext:
{
  "need": null,
  "quantity": null,
  "budget": {
    "minPrice": null,
    "maxPrice": null,
    "maxPriceInclusive": true
  },
  "preferredTime": null,
  "location": null,
  "selectedService": null,
  "selectedPackage": null,
  "selectedProvider": null,
  "packagePreferences": {
    "priorities": []
  },
  "providerPreferences": {
    "priorities": []
  }
}
Lưu context theo sessionId.
Lưu lịch sử hội thoại.
Viết hàm merge context:
Chỉ cập nhật field mới.
Không xóa field cũ ngoài ý muốn.
Không ghi đè toàn bộ context.
Hỗ trợ reset context khi khách nói:
“Bắt đầu lại.”
“Tư vấn lại từ đầu.”
“Bỏ yêu cầu cũ.”
Test bắt buộc

Khách nói:

Khoảng 5 người.

Sau đó:

Dưới 2 triệu.

Context cuối phải giữ được cả số lượng và ngân sách.

Hoàn thành phase khi
Context lưu được nhiều lượt.
Merge đúng.
Reset đúng.
Không mất dữ liệu cũ.
PHASE 2 — AI HIỂU Ý ĐỊNH VÀ CHỌN SERVICE
Mục tiêu

AI hiểu khách muốn dịch vụ gì dù khách không nói đúng tên.

Các phần cần làm
Chatbot-service lấy catalog service thật từ service-service.
Mỗi service gửi cho AI các trường:
serviceId
serviceName
shortDescription
description
notes
condition
categoryName
parentCategoryName
Gửi sang FastAPI:
message hiện tại;
history;
consulting context;
available services.
Gemini nhận diện intent:
SERVICE_CONSULTING
SHOW_SERVICE_PACKAGES
COMPARE_PACKAGES
SHOW_PROVIDERS
COMPARE_PROVIDERS
RESET_CONSULTING
GENERAL_CONVERSATION
UNKNOWN
Gemini chọn service theo ngữ nghĩa.

Ví dụ:

Điều hòa phòng tôi lâu ngày chưa rửa và có mùi

AI chọn:

Vệ sinh máy lạnh
AI trả:
{
  "intent": "SERVICE_CONSULTING",
  "action": "ASK_MORE",
  "selectedServiceId": 5,
  "contextUpdates": {
    "need": "Tổ chức tiệc nhỏ tại nhà"
  },
  "missingFields": [
    "quantity"
  ],
  "reply": "Buổi tiệc của bạn khoảng bao nhiêu người?"
}
Java xác thực serviceId.

Nếu service không tồn tại hoặc không active thì không được lưu.

Test bắt buộc
Khách nói đúng tên service.
Khách nói từ gần nghĩa.
Khách mô tả tình trạng nhưng không nói tên service.
AI trả serviceId sai.
Không có service phù hợp.
Hoàn thành phase khi

AI chọn đúng service từ catalog thật và Java xác thực thành công.

PHASE 3 — HỘI THOẠI LINH HOẠT VÀ KHÁCH ĐỔI Ý
Mục tiêu

Khách không phải nói theo một trình tự cố định.

Các phần cần làm
Mỗi tin nhắn AI phải xác định:
Thông tin mới khách vừa cung cấp.
Thông tin nào đã có.
Khách đang muốn làm gì.
Còn thiếu gì.
Có cần xếp hạng lại không.
AI trả thêm:
{
  "contextUpdates": {},
  "fieldsToClear": [],
  "missingFields": [],
  "requiresReranking": false,
  "rerankTarget": null
}
Xử lý khách nói điều kiện trước.

Ví dụ:

Tôi muốn gói dưới 2 triệu, được đánh giá cao.

AI lưu ngân sách và ưu tiên, sau đó hỏi service còn thiếu.

Xử lý khách cung cấp đủ thông tin trong một câu.

Ví dụ:

Tôi cần nấu ăn tại nhà cho 6 người, dưới 2 triệu, ưu tiên shop uy tín.

Không cần hỏi lại từng bước.

Xử lý đổi ngân sách:
Thôi, tối đa 3 triệu.

Cập nhật ngân sách và yêu cầu xếp hạng lại package.

Xử lý đổi số lượng:
Thực ra là 12 người.

Cập nhật số lượng và xếp hạng lại.

Xử lý đổi ưu tiên:
Không cần gần nữa, ưu tiên uy tín.
Xử lý đổi service:
Thôi, tôi muốn trang trí tiệc.

Khi đổi service:

Xóa selectedPackage.
Xóa selectedProvider nếu không còn liên quan.
Hủy kết quả package/provider cũ.
Giữ budget, location hoặc thời gian nếu vẫn hợp lý.
Quy tắc phụ thuộc
Đổi service
→ package cũ hết hiệu lực
→ provider cũ có thể hết hiệu lực
Đổi package
→ provider đã chọn có thể hết hiệu lực
Đổi budget, quantity, time hoặc priority
→ kết quả xếp hạng cũ hết hiệu lực
Hoàn thành phase khi

Khách có thể hỏi ngang, đổi ý và bổ sung điều kiện mà chatbot vẫn giữ đúng context.

PHASE 4 — JAVA LẤY VÀ LỌC PACKAGE THẬT
Mục tiêu

Lấy package thật và lọc các điều kiện có thể kiểm tra chính xác.

Các phần cần làm
Lấy package theo selectedServiceId.
Chuẩn hóa package DTO:
packageId
serviceId
providerId
name
description
basePrice
durationMinutes
unit
isActive
discount
rating
reviewCount
bookingCount
imageUrl
Java lọc:
đúng serviceId;
package active;
provider hợp lệ;
giá tối thiểu;
giá tối đa;
discount;
provider đã chọn;
trạng thái hoạt động.
Phân biệt:
Dưới 2 triệu
→ price < 2.000.000
Không quá 2 triệu
→ price <= 2.000.000
Nếu không còn package:
Không gọi AI ranking.
Trả thông báo rõ ràng.
Gợi ý khách đổi ngân sách hoặc điều kiện.
Test bắt buộc
Giá nhỏ hơn.
Giá nhỏ hơn hoặc bằng.
Package inactive.
Sai serviceId.
Không có package.
Provider không hợp lệ.
Hoàn thành phase khi

Java luôn trả về danh sách package hợp lệ trước khi gọi AI.

PHASE 5 — AI XẾP HẠNG PACKAGE
Mục tiêu

AI đánh giá package nào phù hợp nhất với nhu cầu hiện tại.

Các phần cần làm
Tạo endpoint:
POST /ai/chatbot/recommend-packages
Request gồm:
consultingContext;
selectedService;
packages đã được Java lọc.
AI đánh giá dựa trên:
nhu cầu;
số lượng;
ngân sách;
tên package;
mô tả package;
giá;
thời lượng;
rating;
reviewCount;
bookingCount;
ưu tiên khách.
AI trả:
{
  "recommendedPackages": [
    {
      "packageId": 101,
      "score": 0.96,
      "reason": "Phù hợp với nhóm 5 người, nằm trong ngân sách và có đánh giá tốt.",
      "highlights": [
        "Phù hợp nhóm từ 3 đến 6 người",
        "Đánh giá 4.9/5",
        "Giá nằm trong ngân sách"
      ],
      "warnings": []
    }
  ]
}
Quy tắc prompt:
Chỉ dùng dữ liệu input.
Không tự tạo package.
Không tạo ID.
Không tạo giá.
Không tạo rating.
Chỉ trả packageId có trong input.
Score từ 0 đến 1.
Không trùng ID.
Không ép đủ 3.
Không phù hợp thì trả rỗng.
Java xác thực:
packageId có thật;
score hợp lệ;
không trùng;
ghép lại package thật;
sắp xếp giảm dần;
lấy tối đa 3.
Quy tắc hiển thị
1 gói phù hợp: hiện 1.
2 gói phù hợp: hiện 2.
Từ 3 trở lên: hiện top 3.
Gói đầu tiên: nhãn “Phù hợp nhất”.
Không có: không hiển thị gói sai.
Hoàn thành phase khi

Chatbot hiển thị đúng top 3 package thật, có điểm và lý do rõ ràng.

PHASE 6 — SO SÁNH PACKAGE
Mục tiêu

Khách có thể hỏi package nào tốt hơn theo từng tiêu chí.

Các phần cần làm
Nhận diện câu hỏi:
“Gói nào tốt hơn?”
“Gói nào được đánh giá cao hơn?”
“Gói nào đáng tiền hơn?”
“Gói nào hợp với tôi hơn?”
Java lấy lại dữ liệu thật của các package cần so sánh.
AI trả:
{
  "recommendedId": 101,
  "summary": "Gói A phù hợp với nhu cầu hiện tại hơn.",
  "items": [
    {
      "packageId": 101,
      "strengths": [
        "Đúng số lượng",
        "Giá thấp hơn"
      ],
      "weaknesses": [
        "Thời lượng ngắn hơn"
      ]
    }
  ]
}
AI phải phân biệt:
Được đánh giá cao nhất
khác với
Phù hợp nhất

Ví dụ:

Gói A rating cao hơn.
Gói B phù hợp số lượng hơn.

AI phải giải thích rõ.

Hoàn thành phase khi

Khách có thể so sánh 2–3 gói và nhận được ưu, nhược điểm dựa trên dữ liệu thật.

PHASE 7 — CHUẨN HÓA VÀ LỌC PROVIDER
Mục tiêu

Chuẩn bị dữ liệu provider thật để AI đánh giá.

Các phần cần làm
Lấy provider theo:
selectedService;
selectedPackage;
khu vực khách;
trạng thái provider.
Chuẩn hóa DTO provider:
providerId
shopName
description
status
isOpen
averageRating
reviewCount
completedBookingCount
cancelRate
responseRate
distanceKm
lowestPrice
travelFee
avatarUrl
Java lọc:
provider đã được duyệt;
provider active;
đúng service hoặc package;
đúng khu vực nếu có dữ liệu;
đang mở nếu khách cần ngay;
trong khoảng cách cho phép;
giá phù hợp;
có lịch nếu hệ thống có dữ liệu.
Khoảng cách phải do backend tính, không để AI tự đoán.
Phạm vi tối thiểu cần có trước

Nếu chưa có đủ dữ liệu, cần ít nhất:

averageRating;
reviewCount;
completedBookingCount;
status;
isOpen;
lowestPrice;
distanceKm nếu cần tìm gần.
Hoàn thành phase khi

Java trả được danh sách provider thật, hợp lệ và thống nhất.

PHASE 8 — AI XẾP HẠNG PROVIDER
Mục tiêu

AI hiểu khách đang ưu tiên uy tín, gần, rẻ hay nhanh.

Các phần cần làm
Tạo endpoint:
POST /ai/chatbot/recommend-providers
AI nhận:
consultingContext;
selectedService;
selectedPackage;
danh sách provider đã lọc.
AI hiểu ưu tiên:
Uy tín
→ rating, reviewCount, completedBookingCount, cancelRate
Gần
→ distanceKm, travelFee, isOpen
Rẻ
→ lowestPrice, discount, travelFee
Nhanh
→ isOpen, availability, responseRate, distance
AI trả:
{
  "recommendedProviders": [
    {
      "providerId": 20,
      "score": 0.95,
      "reason": "Có đánh giá cao, nhiều đơn hoàn thành và nằm gần khách.",
      "highlights": [
        "Đánh giá 4.9/5",
        "Hơn 3.200 đơn hoàn thành",
        "Cách khoảng 1.2 km"
      ],
      "warnings": []
    }
  ]
}
Java xác thực providerId.
Ghép dữ liệu provider thật.
Hiển thị tối đa 3 provider.
Hoàn thành phase khi

Khách có thể đổi từ:

Ưu tiên uy tín

sang:

Thôi, ưu tiên gần hơn

và hệ thống xếp hạng lại provider mà không mất service/package hiện tại.

PHASE 9 — UI CƠ BẢN VÀ KIỂM THỬ TOÀN LUỒNG
Mục tiêu

Đưa toàn bộ chức năng lên giao diện và test từ đầu đến cuối.

Package card cần có
Tên.
Ảnh.
Giá.
Discount.
Thời lượng.
Rating.
Số review.
Mức độ phù hợp.
Lý do.
Nhãn “Phù hợp nhất”.
Nút xem chi tiết.
Nút chọn gói.
Nút so sánh.
Provider card cần có
Tên shop.
Avatar.
Rating.
Số review.
Đơn hoàn thành.
Khoảng cách.
Giá thấp nhất.
Phí di chuyển.
Trạng thái mở cửa.
Mức độ phù hợp.
Lý do.
Nút xem shop.
Nút chọn provider.
Phải phân biệt
Đánh giá khách hàng: 4.9/5
Mức độ phù hợp AI: 96%
Test toàn luồng tối thiểu
Khách nói không đúng tên service.
Khách cung cấp nhiều điều kiện một lúc.
Khách nói ngân sách trước service.
Khách đổi ngân sách.
Khách đổi số lượng.
Khách đổi service.
AI trả ID sai.
Không có package.
Chỉ có một package phù hợp.
Có hơn ba package.
So sánh package.
Xếp hạng provider uy tín.
Đổi sang ưu tiên gần.
AI timeout.
Reset tư vấn.
Hoàn thành phần ưu tiên khi

Luồng sau hoạt động ổn định:

Khách: Tôi cần nấu ăn cho 5 người dưới 2 triệu.
→ Hiển thị top 3 package.

Khách: Gói nào đáng tiền hơn?
→ So sánh package.

Khách: Shop nào uy tín?
→ Hiển thị top 3 provider.

Khách: Thôi, ưu tiên gần hơn.
→ Xếp hạng lại provider.

Khách: Tăng ngân sách lên 3 triệu.
→ Lấy và xếp hạng lại package.

Khách: Chuyển sang trang trí tiệc.
→ Xóa package/provider không còn hợp lệ và tư vấn lại.
PHẦN B — CÁC PHẦN LÀM SAU KHI LÕI ĐÃ ỔN ĐỊNH

Các phần này giúp hệ thống chính xác, ổn định và chuyên nghiệp hơn, nhưng không nên làm trước phần lõi.

PHASE 10 — COMPARE PROVIDER
Mục tiêu

So sánh chi tiết 2–3 provider.

Cần làm
So sánh rating.
So sánh số review.
So sánh đơn hoàn thành.
So sánh giá.
So sánh khoảng cách.
So sánh trạng thái mở cửa.
So sánh uy tín và mức độ phù hợp.
Trả strengths và weaknesses.

Ví dụ kết luận:

Shop A uy tín hơn vì có nhiều đánh giá và đơn hoàn thành hơn.
Shop B gần hơn và có chi phí thấp hơn.
PHASE 11 — FALLBACK HOÀN CHỈNH
Mục tiêu

Chatbot vẫn hoạt động khi Gemini lỗi.

Cần làm

Nếu AI ranking lỗi:

Khách ưu tiên rating → Java sort rating giảm dần.
Khách ưu tiên giá → Java sort giá tăng dần.
Khách ưu tiên gần → Java sort distance tăng dần.
Khách ưu tiên nhanh → ưu tiên isOpen, responseRate, distance.
Không rõ ưu tiên → rating, review, booking.

Xử lý:

timeout;
quota;
JSON lỗi;
ID sai;
mảng rỗng;
score sai;
kết quả trùng.
PHASE 12 — ADJUSTED/BAYESIAN RATING
Mục tiêu

Không để provider 5 sao với 1 review đứng trên provider 4.8 sao với hàng trăm review.

Cần làm

Backend tính adjustedRating dựa trên:

averageRating;
reviewCount;
rating trung bình toàn hệ thống;
số review tối thiểu.

Sau đó gửi adjustedRating sang AI.

PHASE 13 — HYBRID RANKING
Mục tiêu

Giảm việc phụ thuộc hoàn toàn vào điểm do Gemini chấm.

Cần làm
Java chuẩn hóa:
ratingScore
reviewConfidenceScore
bookingScore
priceScore
distanceScore
responseScore
cancellationScore
availabilityScore
AI xác định:
semanticNeedMatch;
ưu tiên khách;
trọng số phù hợp.
Java tính finalScore.

Ví dụ:

finalScore
=
needMatch × weightNeed
+ ratingScore × weightRating
+ priceScore × weightPrice
+ distanceScore × weightDistance
Log thành phần điểm để giải thích.
PHASE 14 — CACHE
Mục tiêu

Giảm số lần gọi database và microservice.

Có thể dùng
Caffeine khi chạy một instance.
Redis khi chạy nhiều instance.
Dữ liệu nên cache
Service catalog.
Category catalog.
Package catalog ít thay đổi.
Provider statistics nếu phù hợp.
TTL gợi ý
3–5 phút

Không cache availability hoặc trạng thái thay đổi nhanh quá lâu.

PHASE 15 — UI HOÀN THIỆN
Cần bổ sung
Badge “Phù hợp nhất”.
Chip “Được đánh giá cao”.
Chip “Giá tốt”.
Thanh match score.
Giao diện so sánh.
Xem thêm kết quả.
Loading skeleton.
Thông báo không có kết quả.
Card cũ hết hiệu lực khi khách đổi điều kiện.
Kiểm tra lại dữ liệu trước khi booking.
PHASE 16 — TEST TOÀN DIỆN VÀ TỐI ƯU
Cần làm
Unit test Java filter.
Unit test merge context.
Unit test context invalidation.
Test FastAPI parser.
Test AI trả JSON lỗi.
Test AI trả ID giả.
Test hiệu năng.
Test đồng thời nhiều session.
Test cache.
Test circuit breaker.
Log thời gian xử lý.
Không log dữ liệu nhạy cảm.
THỨ TỰ CHỐT ĐỂ THỰC HIỆN
Đợt 1 — Hoàn thiện lõi bắt buộc
Phase 1: Context
Phase 2: Chọn service
Phase 3: Hội thoại linh hoạt
Phase 4: Java lọc package
Phase 5: AI ranking package
Phase 6: Compare package
Phase 7: Chuẩn hóa provider
Phase 8: AI ranking provider
Phase 9: UI cơ bản + test

Kết thúc đợt này, Ocean đã có chức năng AI tư vấn hoàn chỉnh ở mức có thể sử dụng và demo.

Đợt 2 — Nâng độ ổn định và chính xác
Phase 10: Compare provider
Phase 11: Fallback hoàn chỉnh
Phase 12: Adjusted rating
Phase 13: Hybrid ranking
Đợt 3 — Tối ưu sản phẩm
Phase 14: Cache
Phase 15: UI hoàn thiện
Phase 16: Test toàn diện
ƯU TIÊN TUYỆT ĐỐI

Không làm ranking provider trước khi dữ liệu provider được chuẩn hóa.

Không làm hybrid ranking trước khi AI ranking cơ bản chạy đúng.

Không làm cache trước khi luồng dữ liệu ổn định.

Không làm UI đẹp trước khi API và response đã chốt.

Không để AI tự tạo service, package, provider hoặc dữ liệu thống kê.

Java luôn phải xác thực ID và ghép dữ liệu thật trước khi trả kết quả.