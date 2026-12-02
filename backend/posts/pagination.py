from rest_framework.pagination import PageNumberPagination
from rest_framework.response import Response


class StandardPagination(PageNumberPagination):
    """?page=2&page_size=10 -> {count, total_pages, page, next, previous, results}.

    The default page size comes from REST_FRAMEWORK["PAGE_SIZE"] in settings.
    """

    page_size_query_param = "page_size"
    max_page_size = 50

    def get_paginated_response(self, data):
        return Response({
            "count": self.page.paginator.count,
            "total_pages": self.page.paginator.num_pages,
            "page": self.page.number,
            "next": self.get_next_link(),
            "previous": self.get_previous_link(),
            "results": data,
        })

    def get_paginated_response_schema(self, schema):
        response = super().get_paginated_response_schema(schema)
        response["properties"]["total_pages"] = {"type": "integer", "example": 3}
        response["properties"]["page"] = {"type": "integer", "example": 1}
        return response
