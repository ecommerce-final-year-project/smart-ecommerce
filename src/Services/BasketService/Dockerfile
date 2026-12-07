FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src

COPY ["src/Services/BasketService/BasketService.csproj", "src/Services/BasketService/"]
COPY ["src/Shared/SharedKernel/SharedKernel.csproj", "src/Shared/SharedKernel/"]
RUN dotnet restore "src/Services/BasketService/BasketService.csproj"

COPY src/Services/BasketService/ src/Services/BasketService/
COPY src/Shared/SharedKernel/ src/Shared/SharedKernel/
RUN dotnet publish "src/Services/BasketService/BasketService.csproj" -c Release -o /app/publish /p:UseAppHost=false

FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS final
WORKDIR /app
EXPOSE 8080
COPY --from=build /app/publish .
ENTRYPOINT ["dotnet", "BasketService.dll"]
