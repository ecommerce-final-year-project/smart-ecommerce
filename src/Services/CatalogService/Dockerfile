FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src

COPY ["src/Services/CatalogService/CatalogService.csproj", "src/Services/CatalogService/"]
COPY ["src/Shared/SharedKernel/SharedKernel.csproj", "src/Shared/SharedKernel/"]
RUN dotnet restore "src/Services/CatalogService/CatalogService.csproj"

COPY src/Services/CatalogService/ src/Services/CatalogService/
COPY src/Shared/SharedKernel/ src/Shared/SharedKernel/
RUN dotnet publish "src/Services/CatalogService/CatalogService.csproj" -c Release -o /app/publish /p:UseAppHost=false

FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS final
WORKDIR /app
EXPOSE 8080
COPY --from=build /app/publish .
ENTRYPOINT ["dotnet", "CatalogService.dll"]
